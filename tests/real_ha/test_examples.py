"""Run the documented packages through HA. Never address a real device or phone."""

import asyncio
from pathlib import Path
from types import SimpleNamespace

import pytest
import yaml
from homeassistant.components.conversation import async_converse
from homeassistant.core import Context, callback
from homeassistant.setup import async_setup_component

from custom_components.deferred_actions.const import DOMAIN, EVENT_PREFIX
from custom_components.deferred_actions.logbook import async_describe_events


def package(name):
    return yaml.safe_load(Path("examples", f"{name}.yaml").read_text(encoding="utf-8"))


@pytest.fixture
async def schedules(hass):
    config = package("schedules")
    assert await async_setup_component(hass, "homeassistant", {})
    assert await async_setup_component(hass, "persistent_notification", {})
    assert await async_setup_component(hass, "conversation", {})
    await hass.async_block_till_done()
    yield config
    # Release the sunset listener installed by HA's automation component.
    await hass.services.async_call("automation", "turn_off", {"entity_id": "all"}, blocking=True)


@pytest.fixture
def phone(hass_admin_user):
    config = package("phone")
    for step in config["automation"][1]["actions"]:
        for trigger in step.get("wait_for_trigger", []):
            trigger["context"]["user_id"] = hass_admin_user.id
    return config


async def test_heater_preset_and_cancel_when_off(hass, entry, schedules):
    manager = entry.runtime_data.manager
    hass.states.async_set("switch.office_heater", "off")

    @callback
    def switch(call):
        hass.states.async_set("switch.office_heater", "on" if call.service == "turn_on" else "off")

    hass.services.async_register("switch", "turn_on", switch)
    hass.services.async_register("switch", "turn_off", switch)
    assert await async_setup_component(hass, "script", schedules)
    assert await async_setup_component(hass, "automation", schedules)
    await hass.async_block_till_done()
    assert len(hass.states.async_entity_ids("automation")) == len(schedules["automation"])
    await hass.services.async_call("script", "heater_for_thirty_minutes", {}, blocking=True)
    job = manager.async_get(job_key="office_heater_auto_off")
    assert job["status"] == "pending"
    assert hass.states.is_state("switch.office_heater", "on")
    hass.states.async_set("switch.office_heater", "off")
    await hass.async_block_till_done()
    assert manager.async_get(job_id=job["id"])["status"] == "cancelled"


async def test_sun_voice_tomorrow_and_execution_time_guard(hass, entry, schedules):
    manager = entry.runtime_data.manager
    assert await async_setup_component(hass, "automation", schedules)
    await hass.async_block_till_done()
    hass.states.async_set("binary_sensor.example", "off")
    hass.states.async_set("sensor.washing_machine", "finished")
    hass.bus.async_fire("schedule_hall_light_tomorrow")
    await hass.async_block_till_done()
    laundry = manager.async_get(name="Laundry reminder")
    assert (
        laundry["conditions"][0]["value_template"]
        == "{{ is_state('binary_sensor.example', 'on') }}"
    )
    hass.states.async_set("binary_sensor.example", "on")
    assert (await manager.async_execute_now(laundry["id"]))["status"] == "completed"
    assert "07:00" in manager.async_get(name="Hall light tomorrow at seven")["execute_at_local"]
    await async_converse(
        hass, schedules["automation"][4]["triggers"][0]["command"], None, Context(), language="en"
    )
    await hass.async_block_till_done()
    alias = schedules["automation"][1]["alias"]
    entity = next(s for s in hass.states.async_all("automation") if s.name == alias)
    await hass.services.async_call(
        "automation", "trigger", {"entity_id": entity.entity_id}, blocking=True
    )
    assert manager.async_get(name="Office lamp timer")["target_entities"] == ["light.office"]
    porch = manager.async_get(name="Porch light after sunset")
    hass.states.async_set("light.porch", "off")
    assert (await manager.async_execute_now(porch["id"]))["status"] == "skipped"


async def test_notification_example_binds_buttons_to_caller_and_revision(
    hass, entry, phone, hass_admin_user, hass_read_only_user, recorded
):
    manager = entry.runtime_data.manager
    messages = asyncio.Queue()

    @callback
    def notify(call):
        messages.put_nowait(call.data)

    hass.services.async_register("notify", "mobile_app_example", notify)
    assert await async_setup_component(hass, "automation", phone)
    await hass.async_block_till_done()
    assert len(hass.states.async_entity_ids("automation")) == 2

    async def message():
        async with asyncio.timeout(5):
            item = await messages.get()
        for _ in range(10):
            await asyncio.sleep(0)
        return item

    async def click(button, user):
        hass.bus.async_fire(
            "mobile_app_notification_action",
            {"action": button["action"]},
            context=Context(user_id=user.id),
        )
        for _ in range(20):
            await asyncio.sleep(0)

    job = await manager.async_create(
        name="Phone test",
        job_key="office_heater_auto_off",
        delay={"minutes": 4},
        sequence=[{"action": "probe.record"}],
    )
    buttons = (await message())["data"]["actions"]
    await click(buttons[1], hass_read_only_user)
    assert manager.async_get(job_id=job["id"])["revision"] == job["revision"]
    snoozed = asyncio.Event()
    release = manager.async_subscribe(
        lambda event: snoozed.set() if event["event"] == "job_updated" else None
    )
    await click(buttons[0], hass_admin_user)
    async with asyncio.timeout(5):
        await snoozed.wait()
    release()
    await manager.async_reschedule(job["id"], delay={"minutes": 3})
    fresh = (await message())["data"]["actions"]
    assert fresh != buttons
    await click(buttons[1], hass_admin_user)
    assert manager.async_get(job_id=job["id"])["status"] == "pending"
    await click(fresh[1], hass_admin_user)
    await hass.async_block_till_done()
    assert manager.async_get(job_id=job["id"])["status"] == "cancelled"
    for status in ("missed", "failed"):
        hass.bus.async_fire(EVENT_PREFIX + status, {"status": status})
        assert status in (await message())["message"]
    assert not recorded


async def test_logbook_only_exposes_fixed_lifecycle_text(hass):
    handlers = {}
    async_describe_events(
        hass, lambda domain, event, describe: handlers.update({event: (domain, describe)})
    )
    assert len(handlers) == 12
    for event, (domain, describe) in handlers.items():
        assert domain == DOMAIN and event.startswith(EVENT_PREFIX)
        entry = describe(
            SimpleNamespace(data={"name": "secret", "error": "secret", "job_id": "secret"})
        )
        assert set(entry) == {"name", "message"}
        assert "secret" not in repr(entry)

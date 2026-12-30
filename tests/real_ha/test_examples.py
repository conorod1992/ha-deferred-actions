"""Run the documented packages through HA. Never address a real device or phone."""

import asyncio
from datetime import datetime, timedelta
from pathlib import Path
from types import SimpleNamespace

import pytest
import yaml
from homeassistant.components.conversation import async_converse
from homeassistant.core import Context, callback
from homeassistant.helpers import script as script_helper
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
    hass, entry, phone, hass_admin_user, hass_read_only_user, recorded, monkeypatch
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

    action_event = "mobile_app_notification_action"
    ready = asyncio.Queue()
    accepted = []
    # HA 2024.12 imported the initializer into the script module directly.
    trigger_helper = getattr(script_helper, "trigger_helper", script_helper)
    initialize = trigger_helper.async_initialize_triggers

    async def observe_buttons(hass, trigger_config, action, *args, **kwargs):
        # Keep HA's real filters and wait handler. Two hits in one event
        # loop turn can overwrite wait.trigger, hiding the first match.
        if {item.get("id") for item in trigger_config} != {"snooze", "cancel"}:
            return await initialize(hass, trigger_config, action, *args, **kwargs)

        async def record(variables, context=None):
            accepted.append(variables["trigger"]["id"])
            await action(variables, context)

        remove = await initialize(hass, trigger_config, record, *args, **kwargs)
        ready.put_nowait(True)
        return remove

    monkeypatch.setattr(trigger_helper, "async_initialize_triggers", observe_buttons)

    async def buttons_for(job):
        async with asyncio.timeout(5):
            buttons = (await messages.get())["data"]["actions"]
            await ready.get()
        assert hass.bus.async_listeners()[action_event] == 2
        for button in buttons:
            assert f"_{job['id']}_{job['revision']}_" in button["action"]
        return buttons

    def click(button, user):
        hass.bus.async_fire(
            action_event, {"action": button["action"]}, context=Context(user_id=user.id)
        )

    job = await manager.async_create(
        name="Phone test",
        job_key="office_heater_auto_off",
        delay={"minutes": 4},
        sequence=[{"action": "probe.record"}],
    )
    buttons = await buttons_for(job)
    # Snoozing restarts the reminder. Wait for its actual list response
    # before rescheduling. Otherwise two runs can both read the new time
    # and issue different button tokens for the very same revision.
    reads = asyncio.Queue()
    read = manager.async_read

    async def observe_read(operation, **filters):
        result = await read(operation, **filters)
        if operation == "list":
            reads.put_nowait(result["jobs"])
        return result

    monkeypatch.setattr(manager, "async_read", observe_read)
    click(buttons[1], hass_read_only_user)
    click(buttons[0], hass_admin_user)
    async with asyncio.timeout(5):
        (snoozed,) = await reads.get()
    assert accepted == ["snooze"]
    assert snoozed["revision"] == job["revision"] + 1
    assert snoozed["status"] == "pending"
    assert datetime.fromisoformat(snoozed["execute_at"]) == datetime.fromisoformat(
        job["execute_at"]
    ) + timedelta(minutes=10)

    updated = await manager.async_reschedule(job["id"], delay={"minutes": 3})
    fresh = await buttons_for(updated)
    assert reads.get_nowait()[0]["revision"] == updated["revision"]
    click(buttons[0], hass_admin_user)
    click(fresh[1], hass_admin_user)
    async with asyncio.timeout(5):
        assert await reads.get() == []
    await hass.async_block_till_done()
    assert accepted == ["snooze", "cancel"]
    assert manager.async_get(job_id=job["id"])["status"] == "cancelled"
    for status in ("missed", "failed"):
        hass.bus.async_fire(EVENT_PREFIX + status, {"status": status})
        async with asyncio.timeout(5):
            assert status in (await messages.get())["message"]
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


async def test_logbook_opt_in_does_not_publish_older_names_or_other_job_data(hass, entry):
    manager = entry.runtime_data.manager
    handlers = {}
    async_describe_events(hass, lambda _, event, describe: handlers.update({event: describe}))
    events = []
    created = EVENT_PREFIX + "created"
    remove = hass.bus.async_listen(created, callback(lambda event: events.append(event)))
    try:
        for enabled in (False, True, False):
            if events:
                manager.update_options({"logbook_names": enabled})
            await manager.async_create(
                name="Office\nheater",
                delay={"minutes": 5},
                sequence=[{"action": "probe.record", "data": {"private": "secret"}}],
                description="secret",
                job_key="secret",
            )
            await hass.async_block_till_done()
    finally:
        remove()
    entries = [handlers[created](event) for event in events]
    assert [item["message"] for item in entries] == [
        "scheduled an action",
        "scheduled an action · Office heater",
        "scheduled an action",
    ]
    assert "secret" not in repr(entries)

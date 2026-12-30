"""Exercise HA's generic on/off routing against real registry selections."""

import asyncio

import pytest
from homeassistant.core import callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import floor_registry as fr
from homeassistant.helpers import label_registry as lr
from homeassistant.setup import async_setup_component

from custom_components.deferred_actions.const import DOMAIN
from custom_components.deferred_actions.models import utc_now
from custom_components.deferred_actions.run_for import recovery_sequence
from custom_components.deferred_actions.targets import inspect_targets, resolve_targets


@pytest.fixture
async def lounge(hass, entry):
    assert await async_setup_component(hass, "homeassistant", {})
    floor = fr.async_get(hass).async_create("Downstairs")
    area = ar.async_get(hass).async_create("Lounge", floor_id=floor.floor_id)
    label = lr.async_get(hass).async_create("Evening")
    devices = dr.async_get(hass)
    device = devices.async_get_or_create(
        config_entry_id=entry.entry_id, identifiers={("probe", "heater")}
    )
    devices.async_update_device(device.id, area_id=area.id)
    registry = er.async_get(hass)
    for domain, name in (
        ("switch", "heater"),
        ("sensor", "temperature"),
        ("binary_sensor", "door"),
    ):
        entity = registry.async_get_or_create(
            domain, "probe", name, suggested_object_id=name, device_id=device.id, original_name=name
        )
        registry.async_update_entity(entity.entity_id, labels={label.label_id})
        hass.states.async_set(entity.entity_id, "on" if domain == "switch" else "unavailable")
    await hass.async_block_till_done()
    return {
        "device_id": device.id,
        "area_id": area.id,
        "floor_id": floor.floor_id,
        "label_id": label.label_id,
    }


@pytest.fixture
def relay(hass):
    calls = []

    @callback
    def handle(call):
        calls.append(call.service)
        assert call.data["entity_id"] == ["switch.heater"]
        hass.states.async_set("switch.heater", "on" if call.service == "turn_on" else "off")

    for service in ("turn_on", "turn_off", "toggle"):
        hass.services.async_register("switch", service, handle)
    return calls


def command(target, service="turn_off"):
    return {"action": f"homeassistant.{service}", "target": target}


async def schedule(manager, step):
    result = await manager.async_create(name="Lounge", sequence=[step], delay={"minutes": 5})
    job = manager.jobs[result["id"]]
    job.execute_at = utc_now()
    return job


@pytest.mark.parametrize("selector", ["area_id", "label_id", "floor_id", "device_id"])
@pytest.mark.parametrize("service", ["turn_on", "turn_off", "toggle"])
async def test_generic_call_ignores_offline_sensors(hass, entry, lounge, relay, selector, service):
    if service == "turn_on":
        hass.states.async_set("switch.heater", "off")
    failures = []

    @callback
    def failed(event):
        failures.append(event.data["job_id"])

    hass.bus.async_listen(f"{DOMAIN}_job_failed", failed)
    manager = entry.runtime_data.manager
    job = await schedule(manager, command({selector: lounge[selector]}, service))
    await manager._async_due_callback(utc_now())
    await hass.async_block_till_done()
    assert relay == [service]
    assert hass.states.is_state("switch.heater", "on" if service == "turn_on" else "off")
    assert job.status == "completed" and not job.terminal_reason
    assert not failures


async def test_only_unsupported_entities_do_not_count_as_ready(hass, entry, lounge, relay):
    er.async_get(hass).async_update_entity("switch.heater", labels=set())
    hass.states.async_set("sensor.temperature", "20")
    hass.states.async_set("binary_sensor.door", "off")
    manager = entry.runtime_data.manager
    step = command({"label_id": lounge["label_id"]})
    job = await schedule(manager, step)
    result = await manager.async_execute_now(job.id)
    assert result["status"] == "failed" and not relay
    assert not inspect_targets(hass, [step]).ready


def add_member(hass, lounge, domain, name, state="on"):
    registry = er.async_get(hass)
    entity = registry.async_get_or_create(domain, "probe", name, suggested_object_id=name)
    registry.async_update_entity(entity.entity_id, area_id=lounge["area_id"])
    hass.states.async_set(entity.entity_id, state)
    return entity.entity_id


@pytest.mark.parametrize("kind", ["cold", "offline", "unregistered", "disabled"])
async def test_mixed_turn_off_preserves_genuine_failures(hass, entry, lounge, relay, kind):
    manager = entry.runtime_data.manager
    manager._cold_start = kind == "cold"
    failures = []

    @callback
    def failed(event):
        failures.append(event.data["job_id"])

    @callback
    def light(call):
        assert call.data["entity_id"] == ["light.lamp"]

    hass.bus.async_listen(f"{DOMAIN}_job_failed", failed)
    if kind != "cold":
        lamp = add_member(hass, lounge, "light", "lamp", "unavailable")
        if kind != "unregistered":
            hass.services.async_register("light", "turn_off", light)
        if kind == "disabled":
            er.async_get(hass).async_update_entity(lamp, disabled_by=er.RegistryEntryDisabler.USER)
    job = await schedule(manager, command({"area_id": lounge["area_id"]}))
    await manager._async_due_callback(utc_now())
    await hass.async_block_till_done()
    assert relay == ["turn_off"] and not manager._readiness
    if kind in ("offline", "unregistered"):
        assert job.status == "failed" and failures == [job.id]
        assert "light.lamp" in job.last_error and "sensor." not in job.last_error
    else:
        assert job.status == "completed" and not failures and not job.terminal_reason


@pytest.mark.parametrize("kind", ["only", "mixed", "late_state", "cancel"])
async def test_wait_for_downstream_registration(hass, entry, lounge, relay, kind):
    manager = entry.runtime_data.manager
    manager._cold_start = kind != "only"
    hass.services.async_remove("switch", "turn_off")
    if kind == "late_state":
        hass.states.async_set("switch.heater", "unavailable")
    calls = []

    @callback
    def turn_off(call):
        calls.append(call.domain)
        hass.states.async_set(call.data["entity_id"][0], "off")

    if kind == "mixed":
        add_member(hass, lounge, "light", "lamp")
        hass.services.async_register("light", "turn_off", turn_off)
    job = await schedule(manager, command({"area_id": lounge["area_id"]}))
    await manager._async_due_callback(utc_now())
    assert job.id in manager._readiness and not calls
    done = asyncio.Event()
    manager.async_subscribe(lambda ev: done.set() if ev["event"] == "job_completed" else None)
    if kind == "cancel":
        await manager.async_cancel(job.id)
    hass.services.async_register("switch", "turn_off", turn_off)
    if kind == "cancel":
        await hass.async_block_till_done()
        assert not calls and not manager._readiness and job.status == "cancelled"
        return
    if kind == "late_state":
        await hass.async_block_till_done()
        assert not calls
        hass.states.async_set("switch.heater", "on")
    async with asyncio.timeout(5):
        await done.wait()
    await manager._async_due_callback(utc_now())
    assert sorted(calls) == (["light", "switch"] if kind == "mixed" else ["switch"])
    assert not manager._readiness and not job.terminal_reason


async def test_matching_service_is_action_specific_and_extensible(hass, entry, lounge, relay):
    member = add_member(hass, lounge, "garden", "sprayer")
    scene = add_member(hass, lounge, "scene", "dinner")
    target = {"area_id": lounge["area_id"]}
    called = []

    @callback
    def spray(call):
        called.extend(call.data["entity_id"])

    hass.services.async_register("garden", "turn_on", spray)
    assert resolve_targets(hass, "homeassistant.turn_on", target) == {
        "switch.heater",
        member,
        scene,
    }
    for service in ("turn_off", "toggle"):
        assert resolve_targets(hass, f"homeassistant.{service}", target) == {"switch.heater"}
    assert resolve_targets(hass, "switch.turn_on", target) == {"switch.heater"}
    assert resolve_targets(hass, "homeassistant.update_entity", target) >= {
        "sensor.temperature",
        member,
    }
    er.async_get(hass).async_update_entity(scene, area_id=None)
    manager = entry.runtime_data.manager
    job = await schedule(manager, command(target, "turn_on"))
    await manager._async_due_callback(utc_now())
    assert called == [member] and relay == ["turn_on"] and job.status == "completed"


@pytest.mark.parametrize("state", ["unavailable", "20"])
async def test_explicit_unsupported_target_remains_visible(hass, entry, lounge, state):
    hass.states.async_set("sensor.temperature", state)
    target = {"entity_id": ["sensor.temperature"]}
    assert resolve_targets(hass, "homeassistant.turn_off", target) == {"sensor.temperature"}
    manager = entry.runtime_data.manager
    job = await schedule(manager, command(target))
    result = await manager.async_execute_now(job.id)
    assert result["status"] == "failed" and "sensor.temperature" in result["last_error"]


async def test_custom_registration_wakes_previously_empty_selection(hass, entry, lounge):
    er.async_get(hass).async_update_entity("switch.heater", labels=set())
    member = add_member(hass, lounge, "garden", "sprayer")
    er.async_get(hass).async_update_entity(member, labels={lounge["label_id"]})
    manager = entry.runtime_data.manager
    job = await schedule(manager, command({"label_id": lounge["label_id"]}))
    await manager._async_due_callback(utc_now())
    assert job.id in manager._readiness
    done = asyncio.Event()
    manager.async_subscribe(lambda ev: done.set() if ev["event"] == "job_completed" else None)
    calls = []

    @callback
    def spray(call):
        calls.extend(call.data["entity_id"])

    hass.services.async_register("garden", "turn_off", spray)
    async with asyncio.timeout(5):
        await done.wait()
    assert calls == [member] and not manager._readiness and not job.terminal_reason


async def test_explicit_member_also_selected_by_area_is_not_filtered(hass, lounge, relay):
    target = {"entity_id": ["sensor.temperature"], "area_id": lounge["area_id"]}
    status = inspect_targets(hass, [command(target)])
    assert status.ready == {"switch.heater"} and status.missing == {"sensor.temperature"}
    assert resolve_targets(hass, "homeassistant.turn_off", target) == {
        "switch.heater",
        "sensor.temperature",
    }


async def test_generic_run_for_freezes_only_eligible_members(hass, entry, lounge, relay):
    target = {"area_id": lounge["area_id"]}
    hass.states.async_set("switch.heater", "off")
    data = {
        "start_action": "homeassistant.turn_on",
        "end_action": "homeassistant.turn_off",
        "duration": 120,
    }
    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(
            DOMAIN,
            "run_for",
            {**data, "target": {**target, "exclude": {"entity_id": "switch.heater"}}},
            blocking=True,
            return_response=True,
        )
    assert not relay
    result = await hass.services.async_call(
        DOMAIN, "run_for", {**data, "target": target}, blocking=True, return_response=True
    )
    job = result["job"]
    frozen = {"entity_id": ["switch.heater"]}
    assert relay == ["turn_on"] and job["sequence"] == [command(frozen)]
    assert await hass.config_entries.async_reload(entry.entry_id)
    manager = entry.runtime_data.manager
    add_member(hass, lounge, "switch", "replacement")
    other = ar.async_get(hass).async_create("Other")
    er.async_get(hass).async_update_entity("switch.heater", area_id=other.id)
    assert resolve_targets(hass, "homeassistant.turn_off", target) == {"switch.replacement"}
    assert manager.jobs[job["id"]].sequence == [command(frozen)]
    assert (await manager.async_execute_now(job["id"]))["status"] == "completed"
    assert relay == ["turn_on", "turn_off"]
    assert hass.states.is_state("switch.replacement", "on")
    # Generic calls must not acquire permission to replay as automatic recovery.
    assert not recovery_sequence(hass, [command(frozen, "turn_on")], job["sequence"])[0]

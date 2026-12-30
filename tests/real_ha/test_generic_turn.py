"""Exercise HA's generic on/off routing against real registry selections."""

import pytest
from homeassistant.core import callback
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import floor_registry as fr
from homeassistant.helpers import label_registry as lr
from homeassistant.setup import async_setup_component

from custom_components.deferred_actions.const import DOMAIN
from custom_components.deferred_actions.models import utc_now
from custom_components.deferred_actions.targets import inspect_targets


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

"""Check HA helper domains and registry references against real entity services."""

import pytest
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.setup import async_setup_component

from custom_components.deferred_actions.const import DOMAIN


@pytest.fixture
async def helper(hass, entry):
    assert await async_setup_component(
        hass, "input_boolean", {"input_boolean": {"review": {"initial": False}}}
    )
    await hass.async_block_till_done()
    entity_id = "input_boolean.review"
    assert hass.states.is_state(entity_id, "off")
    return er.async_get(hass).async_get(entity_id)


async def service(hass, operation, **data):
    result = await hass.services.async_call(
        DOMAIN, operation, data, blocking=True, return_response=True
    )
    return result["job"]


async def test_legacy_entity_data_still_pairs_on_a_helper(hass, helper):
    job = await service(
        hass,
        "run_for",
        duration="00:05:00",
        start_sequence={"action": "input_boolean.turn_on", "data": {"entity_id": helper.entity_id}},
        end_sequence={"action": "input_boolean.turn_off", "data": {"entity_id": helper.entity_id}},
    )
    assert hass.states.is_state(helper.entity_id, "on")
    assert job["sequence"][0]["target"] == {"entity_id": [helper.entity_id]}
    result = await service(hass, "execute_now", job_id=job["id"])
    assert result["status"] == "completed" and hass.states.is_state(helper.entity_id, "off")


async def test_missing_helper_in_service_data_is_not_reported_as_completed(hass, helper):
    job = await service(
        hass,
        "create",
        name="Missing",
        delay="00:05:00",
        sequence={"action": "input_boolean.turn_on", "data": {"entity_id": "input_boolean.absent"}},
    )
    result = await service(hass, "execute_now", job_id=job["id"])
    assert result["status"] == "failed"
    assert "input_boolean.absent" in result["last_error"]


async def test_helper_device_without_matching_entity_is_rejected(hass, entry, helper):
    device = dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id, identifiers={("probe", "unrelated")}
    )
    with pytest.raises(ServiceValidationError, match="matching entities"):
        await service(
            hass,
            "run_for",
            duration="00:05:00",
            start_action="input_boolean.turn_on",
            target={"device_id": device.id},
        )
    assert not entry.runtime_data.manager.jobs


async def test_registered_helper_domain_is_an_entity_component(hass, entry):
    assert await async_setup_component(
        hass, "input_number", {"input_number": {"volume": {"min": 0, "max": 10}}}
    )
    job = await service(
        hass,
        "create",
        name="Missing number",
        delay="00:05:00",
        sequence={
            "action": "input_number.set_value",
            "data": {"entity_id": "input_number.absent", "value": 4},
        },
    )
    result = await service(hass, "execute_now", job_id=job["id"])
    assert result["status"] == "failed"
    assert "input_number.absent" in result["last_error"]

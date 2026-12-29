"""One-off executions must not retain action data for the lifetime of HA."""

import asyncio

import pytest
from homeassistant.const import EVENT_HOMEASSISTANT_STOP
from homeassistant.core import callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.script import DATA_SCRIPTS, Script

from custom_components.deferred_actions.const import DOMAIN


def registered(hass):
    scripts = hass.data.get(DATA_SCRIPTS, [])
    return [
        item["instance"] for item in (scripts.values() if isinstance(scripts, dict) else scripts)
    ]


@pytest.mark.parametrize("outcome", ["completed", "failed", "cancelled"])
async def test_script_lifetime(hass, entry, recorded, outcome):
    manager = entry.runtime_data.manager
    entered = asyncio.Event()

    @callback
    def mark(call):
        entered.set()
        if outcome == "failed":
            raise HomeAssistantError("test error")

    hass.services.async_register("probe", "mark", mark)
    action = [{"action": "probe.mark", "data": {"private_value": "one-off data"}}]
    if outcome == "cancelled":
        action.append({"delay": "00:20:00"})
    for index in range(3):
        entered.clear()
        created = await manager.async_create(
            name="Ephemeral", delay={"minutes": 10}, sequence=action
        )
        running = asyncio.create_task(manager.async_execute_now(created["id"]))
        async with asyncio.timeout(5):
            await entered.wait()
            if outcome == "cancelled":
                await manager.async_stop(created["id"])
            assert (await running)["status"] == outcome
        if index == 0:
            stop_listeners = hass.bus.async_listeners().get(EVENT_HOMEASSISTANT_STOP, 0)
    assert not [s for s in registered(hass) if s.domain == DOMAIN and s.sequence]
    assert hass.bus.async_listeners().get(EVENT_HOMEASSISTANT_STOP, 0) == stop_listeners


async def test_run_for_releases_start_and_end_only(hass, entry, recorded):
    unrelated = Script(hass, [], "Existing automation", "automation")
    before = registered(hass)
    result = await hass.services.async_call(
        DOMAIN,
        "run_for",
        {
            "duration": "00:10:00",
            "start_sequence": {"action": "probe.record"},
            "end_sequence": {"action": "probe.record"},
        },
        blocking=True,
        return_response=True,
    )
    await entry.runtime_data.manager.async_execute_now(result["job"]["id"])
    assert len(recorded) == 2
    assert registered(hass) == before
    assert unrelated in before

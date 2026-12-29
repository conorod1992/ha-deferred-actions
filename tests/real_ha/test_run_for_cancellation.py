"""Interrupt run_for at cleanup boundaries after a failed start."""

import asyncio

import pytest
from homeassistant.exceptions import HomeAssistantError

from custom_components.deferred_actions.const import DOMAIN
from custom_components.deferred_actions.storage import DeferredActionsStorage


async def run(hass):
    return await hass.services.async_call(
        DOMAIN,
        "run_for",
        {
            "duration": "00:05:00",
            "start_action": "switch.turn_on",
            "target": {"entity_id": "switch.heater"},
            "job_key": "heat",
            "conflict_mode": "reject_same_key",
        },
        blocking=True,
        return_response=True,
    )


@pytest.mark.parametrize("stage", ["recovery", "record", "release"])
async def test_late_cancellation_cannot_interrupt_start_cleanup(hass, entry, monkeypatch, stage):
    manager = entry.runtime_data.manager
    hass.states.async_set("switch.heater", "off")
    reached = asyncio.Event()
    release = asyncio.Event()
    effects = []

    async def hold():
        reached.set()
        await release.wait()

    async def turn_on(call):
        effects.append("on")
        hass.states.async_set("switch.heater", "on")
        raise HomeAssistantError("after effect")

    async def turn_off(call):
        if stage == "recovery":
            await hold()
        effects.append("off")
        hass.states.async_set("switch.heater", "off")

    hass.services.async_register("switch", "turn_on", turn_on)
    hass.services.async_register("switch", "turn_off", turn_off)
    if stage != "recovery":
        method = "async_fail_start" if stage == "record" else "async_abort_create"
        original = getattr(manager, method)

        async def hold_before_cleanup(*args, **kwargs):
            await hold()
            return await original(*args, **kwargs)

        monkeypatch.setattr(manager, method, hold_before_cleanup)

    pending = asyncio.create_task(run(hass))
    async with asyncio.timeout(5):
        try:
            await reached.wait()
            pending.cancel()
            await asyncio.sleep(0)
            pending.cancel()
            await asyncio.sleep(0)
        finally:
            release.set()
        with pytest.raises(asyncio.CancelledError):
            await pending
    assert effects == ["on", "off"]
    assert hass.states.is_state("switch.heater", "off")
    assert not manager._create_reservations
    assert not manager._start_intents
    assert await DeferredActionsStorage(hass).async_load() == ({}, [])

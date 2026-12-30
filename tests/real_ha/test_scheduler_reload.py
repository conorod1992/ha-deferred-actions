"""Use real config entry reloads, including indirect requests from inside HA Script."""

import asyncio
from unittest.mock import AsyncMock

import pytest
from homeassistant.config_entries import ConfigEntryState
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.signal import KEY_HA_STOP
from homeassistant.setup import async_setup_component

from custom_components.deferred_actions.models import InvalidActionError, utc_now
from custom_components.deferred_actions.storage import DeferredActionsStorage


async def schedule(manager, *steps):
    return await manager.async_create(name="Lifecycle", delay={"minutes": 5}, sequence=list(steps))


@pytest.mark.parametrize(
    "kind", ["accepted", "early_shutdown", "rejected", "remaining", "unreached"]
)
async def test_scheduled_restart_outcome(hass, entry, recorded, monkeypatch, kind):
    """Run HA's actual restart service and shutdown jobs in the test instance."""
    assert await async_setup_component(hass, "homeassistant", {})
    manager = entry.runtime_data.manager
    monkeypatch.setattr(
        "homeassistant.config.async_check_ha_config_file",
        AsyncMock(return_value="invalid configuration" if kind == "rejected" else None),
    )
    steps = [{"action": "homeassistant.restart"}]
    if kind == "early_shutdown":
        from homeassistant.components.homeassistant import async_set_stop_handler

        async def restart(instance, requested):
            assert requested
            instance.data[KEY_HA_STOP] = asyncio.create_task(instance.async_stop())
            await asyncio.sleep(0.05)

        async_set_stop_handler(hass, restart)
    if kind == "remaining":
        steps += [{"delay": "00:05:00"}, {"action": "probe.record"}]
    if kind == "unreached":

        async def shutdown(call):
            hass.data[KEY_HA_STOP] = asyncio.create_task(hass.async_stop())
            await asyncio.sleep(0.1)

        hass.services.async_register("probe", "shutdown", shutdown)
        steps = [{"action": "probe.shutdown"}, {"action": "probe.record"}, *steps]
    job = await schedule(manager, *steps)
    manager.jobs[job["id"]].execute_at = utc_now()
    async with asyncio.timeout(10):
        await manager._async_due_callback(utc_now())
        if kind != "rejected":
            await hass.data[KEY_HA_STOP]
    jobs, rejected = await DeferredActionsStorage(hass).async_load()
    assert not rejected and not recorded
    accepted = kind in {"accepted", "early_shutdown"}
    assert jobs[job["id"]].status == ("completed" if accepted else "failed")


async def test_unrelated_reload_still_dispatches(hass, entry, recorded, monkeypatch):
    assert await async_setup_component(hass, "homeassistant", {})
    manager = entry.runtime_data.manager
    reload = AsyncMock(return_value=True)
    monkeypatch.setattr(hass.config_entries, "async_reload", reload)
    job = await schedule(
        manager,
        {"action": "homeassistant.reload_config_entry", "data": {"entry_id": "other"}},
        {"action": "probe.record"},
    )
    assert (await manager.async_execute_now(job["id"]))["status"] == "completed"
    reload.assert_awaited_once_with("other")
    assert len(recorded) == 1


async def test_indirect_reload_during_run_for_recovers_only_once(hass, entry):
    effects = []
    done = asyncio.Event()
    hass.states.async_set("switch.boiler", "off")

    async def change(call):
        effects.append(call.service)
        if call.service == "turn_on":
            hass.states.async_set("switch.boiler", "on")
            await hass.config_entries.async_reload(entry.entry_id)
        else:
            hass.states.async_set("switch.boiler", "off")
            done.set()

    hass.services.async_register("switch", "turn_on", change)
    hass.services.async_register("switch", "turn_off", change)
    async with asyncio.timeout(8):
        with pytest.raises(asyncio.CancelledError):
            await hass.services.async_call(
                "deferred_actions",
                "run_for",
                {
                    "start_action": "switch.turn_on",
                    "target": {"entity_id": "switch.boiler"},
                    "duration": "00:05:00",
                },
                blocking=True,
                return_response=True,
            )
        await done.wait()
        await hass.async_block_till_done()
        assert entry.state is ConfigEntryState.LOADED and entry.runtime_data.manager.available
        assert effects == ["turn_on", "turn_off"]


@pytest.mark.parametrize("kind", ["direct", "nested", "entity", "device"])
async def test_prevent_explicit_self_reload(hass, entry, kind):
    manager = entry.runtime_data.manager
    step = {"action": "homeassistant.reload_config_entry", "data": {"entry_id": entry.entry_id}}
    if kind == "nested":
        step = {"repeat": {"count": 1, "sequence": [step]}}
    if kind == "device":
        device = dr.async_get(hass).async_get_or_create(
            config_entry_id=entry.entry_id, identifiers={("probe", "device")}
        )
        step = {"action": "homeassistant.reload_config_entry", "target": {"device_id": device.id}}
    if kind == "entity":
        entity = next(iter(er.async_entries_for_config_entry(er.async_get(hass), entry.entry_id)))
        step = {
            "action": "homeassistant.reload_config_entry",
            "target": {"entity_id": entity.entity_id},
        }
    with pytest.raises(InvalidActionError, match="cannot reload its own"):
        await schedule(manager, step)
    legacy = await schedule(manager, {"event": "old"})
    manager.jobs[legacy["id"]].sequence = [step]
    outcome = await manager.async_execute_now(legacy["id"])
    assert outcome["status"] == "failed" and "cannot reload its own" in outcome["last_error"]
    assert entry.runtime_data.manager is manager and manager.available


async def test_cancelled_unload_restores_scheduler(hass, entry, recorded, monkeypatch):
    manager = entry.runtime_data.manager
    job = await schedule(manager, {"action": "probe.record"})
    manager._retry_delay = 1
    with monkeypatch.context() as patch:
        patch.setattr(manager._storage, "async_save", AsyncMock(side_effect=asyncio.CancelledError))
        with pytest.raises(asyncio.CancelledError):
            await manager.async_unload()
    assert manager.available and manager.scheduler_active
    await manager._async_retry_storage(utc_now())
    assert (await manager.async_execute_now(job["id"]))["status"] == "completed"
    assert len(recorded) == 1


@pytest.mark.parametrize("kind", ["template", "indirect", "scheduled"])
async def test_indirect_reload_hands_off_the_claim(hass, entry, recorded, kind):
    assert await async_setup_component(hass, "homeassistant", {})
    manager = entry.runtime_data.manager

    async def indirect(call):
        assert await hass.config_entries.async_reload(entry.entry_id)

    hass.services.async_register("probe", "indirect", indirect)
    step = {"action": "probe.indirect"}
    if kind != "indirect":
        step = {
            "action": "homeassistant.reload_config_entry",
            "data": {"entry_id": "{{ '" + entry.entry_id + "' }}"},
        }
    job = await schedule(manager, step, {"action": "probe.record"})
    async with asyncio.timeout(8):
        if kind == "scheduled":
            manager.jobs[job["id"]].execute_at = utc_now()
            await manager._async_due_callback(utc_now())
        else:
            with pytest.raises(asyncio.CancelledError):
                await manager.async_execute_now(job["id"])
        await hass.async_block_till_done()
        replacement = entry.runtime_data.manager
        assert entry.state is ConfigEntryState.LOADED and replacement.available
        assert replacement is not manager and not manager.available
        await replacement._async_due_callback(utc_now())
        assert replacement.jobs[job["id"]].status == "failed"
        assert not recorded
        fresh = await schedule(replacement, {"action": "probe.record"})
        assert (await replacement.async_execute_now(fresh["id"]))["status"] == "completed"
        jobs, rejected = await DeferredActionsStorage(hass).async_load()
        assert not rejected and jobs[fresh["id"]].status == "completed"
        assert len(recorded) == 1

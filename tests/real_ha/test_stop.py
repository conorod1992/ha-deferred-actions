"""HA script interruption should finalize a claim once, without replay."""

import asyncio

import pytest
from homeassistant.core import callback

from custom_components.deferred_actions.const import DOMAIN
from custom_components.deferred_actions.models import ConflictError
from custom_components.deferred_actions.storage import DeferredActionsStorage


async def start_delay(hass, manager, *, job_key=None):
    entered = asyncio.Event()
    events = []

    @callback
    def mark(call):
        entered.set()

    hass.services.async_register("probe", "mark", mark)
    manager.async_subscribe(lambda event: events.append(event["event"]))
    job = await manager.async_create(
        name="Long job",
        job_key=job_key,
        delay={"hours": 1},
        sequence=[{"action": "probe.mark"}, {"delay": "01:00:00"}, {"action": "probe.record"}],
    )
    task = asyncio.create_task(
        hass.services.async_call(
            DOMAIN, "execute_now", {"job_id": job["id"]}, blocking=True, return_response=True
        )
    )
    async with asyncio.timeout(5):
        await entered.wait()
    return job["id"], task, events


@pytest.mark.parametrize("reason", ["cancel", "reload", "shutdown"])
async def test_interrupt_running_job(hass, entry, recorded, reason):
    manager = entry.runtime_data.manager
    job_id, task, events = await start_delay(hass, manager)
    if reason == "cancel":
        task.cancel()
    elif reason == "reload":
        assert await hass.config_entries.async_reload(entry.entry_id)
    else:
        await hass.async_stop()
    with pytest.raises(asyncio.CancelledError):
        await task
    assert not recorded
    assert events.count("job_failed") == 1 and "job_completed" not in events
    assert not manager._running and not manager._execution_tasks
    jobs, _ = await DeferredActionsStorage(hass).async_load()
    assert jobs[job_id].status == "failed"
    assert "interrupted" in jobs[job_id].last_error
    if reason != "shutdown":
        await entry.runtime_data.manager.async_delete(job_id)
        assert not entry.runtime_data.manager.jobs


async def test_simultaneous_stops_finalize_once(hass, entry, recorded):
    manager = entry.runtime_data.manager
    job_id, task, events = await start_delay(hass, manager)
    results = await asyncio.gather(manager.async_stop(job_id), manager.async_stop(job_id))
    assert all(result["status"] == "cancelled" for result in results)
    assert (await task)["job"]["status"] == "cancelled"
    assert events.count("job_cancelled") == 1 and "job_completed" not in events
    assert not recorded and not manager._running


async def test_running_key_is_protected_until_stop(hass, entry, recorded):
    manager = entry.runtime_data.manager
    job_id, task, _ = await start_delay(hass, manager, job_key="occupied")
    create = {"name": "New", "delay": {"hours": 1}, "sequence": [{"action": "probe.record"}]}
    try:
        for mode in ("reject_same_key", "replace_same_key", "cancel_same_key"):
            with pytest.raises(ConflictError):
                await manager.async_create(**create, job_key="occupied", conflict_mode=mode)
        other = await manager.async_create(**create)
        with pytest.raises(ConflictError):
            await manager.async_update(other["id"], job_key="occupied")
        assert manager.async_get(job_key="occupied")["id"] == job_id
    finally:
        await manager.async_stop(job_id)
        await task
    replacement = await manager.async_create(
        **create, job_key="occupied", conflict_mode="reject_same_key"
    )
    assert manager.async_get(job_key="occupied")["id"] == replacement["id"]
    assert not recorded

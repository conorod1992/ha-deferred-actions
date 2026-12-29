"""Check readiness listeners, grace limits and truthful script outcomes."""

import asyncio
from datetime import timedelta

from homeassistant.core import callback

from custom_components.deferred_actions.const import DOMAIN
from custom_components.deferred_actions.models import utc_now


async def prepare(manager, key, **extra):
    result = await manager.async_create(
        name=key,
        delay={"minutes": 5},
        sequence=[{"action": "probe.record", "target": {"entity_id": f"switch.{key}"}}],
        **extra,
    )
    return manager.jobs[result["id"]]


async def test_ready_independent_job_and_cancel_during_wait(hass, entry, recorded):
    manager = entry.runtime_data.manager
    waiting = await prepare(manager, "heater")
    cancelled = await prepare(manager, "cancelled")
    other = await prepare(manager, "probe")
    hass.states.async_set("switch.heater", "unavailable")
    for job in manager.jobs.values():
        job.execute_at = utc_now() - timedelta(seconds=10)
    await manager._storage.async_save(manager.jobs)
    first, second = asyncio.Event(), asyncio.Event()

    @callback
    def completed(event):
        if event.data["job_id"] == other.id:
            first.set()
        if event.data["job_id"] == waiting.id:
            second.set()

    hass.bus.async_listen(f"{DOMAIN}_job_completed", completed)
    assert await hass.config_entries.async_reload(entry.entry_id)
    manager = entry.runtime_data.manager
    async with asyncio.timeout(5):
        await first.wait()
        assert len(recorded) == 1
        assert manager.async_get(job_id=waiting.id)["waiting_for_targets"]
        await manager.async_cancel(cancelled.id)
        assert cancelled.id not in manager._readiness
        hass.states.async_set("switch.cancelled", "on")
        hass.states.async_set("switch.heater", "on")
        await second.wait()
    assert not manager._readiness
    assert len(recorded) == 2
    assert manager.jobs[waiting.id].status == "completed"
    assert manager.jobs[cancelled.id].status == "cancelled"


async def test_expiry_grace_and_readiness_timeout(hass, entry, recorded):
    manager = entry.runtime_data.manager
    timeout = await prepare(manager, "timeout")
    expired = await prepare(manager, "expired")
    missed = await prepare(manager, "missed", overdue_grace={"seconds": 15})
    for job in manager.jobs.values():
        job.execute_at = utc_now() - timedelta(seconds=10)
    expired.valid_until = utc_now() + timedelta(seconds=5)
    manager._startup_pending = {job.id: job.revision for job in manager.jobs.values()}
    await manager._async_due_callback(utc_now())
    assert len(manager._readiness) == 3
    await manager._async_due_callback(utc_now() + timedelta(seconds=65))
    assert expired.status == "expired" and missed.status == "missed"
    assert timeout.status == "failed" and "switch.timeout" in timeout.last_error
    assert not recorded and not manager._readiness


async def test_nested_target_not_required_and_inline_condition_not_completed(hass, entry, recorded):
    manager = entry.runtime_data.manager
    false = {"condition": "state", "entity_id": "switch.probe", "state": "off"}
    config = {"name": "Check", "delay": {"minutes": 5}}
    job = await manager.async_create(
        **config,
        sequence=[
            {
                "if": [false],
                "then": [{"action": "probe.record", "target": {"entity_id": "switch.absent"}}],
            },
            {"action": "probe.record"},
        ],
    )
    assert (await manager.async_execute_now(job["id"]))["status"] == "completed"
    stopped = await manager.async_create(**config, sequence=[false, {"action": "probe.record"}])
    result = await manager.async_execute_now(stopped["id"])
    assert result["status"] == "skipped" and "stopped early" in result["terminal_reason"]
    assert len(recorded) == 1


async def test_partially_available_targets_warn_without_blocking(hass, entry, recorded):
    manager = entry.runtime_data.manager
    job = await manager.async_create(
        name="Multi",
        delay={"minutes": 5},
        sequence=[
            {"action": "probe.record", "target": {"entity_id": ["switch.probe", "switch.away"]}}
        ],
    )
    result = await manager.async_execute_now(job["id"])
    assert result["status"] == "completed" and "switch.away" in result["terminal_reason"]
    assert len(recorded) == 1

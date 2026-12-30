"""Exercise rollback and bounded recovery above both HA Store failure modes."""

import asyncio
from datetime import timedelta
from unittest.mock import patch

import pytest
from homeassistant.core import callback
from homeassistant.helpers import issue_registry as ir

from custom_components.deferred_actions import manager as scheduler
from custom_components.deferred_actions.const import DOMAIN
from custom_components.deferred_actions.models import StorageError, utc_now
from custom_components.deferred_actions.storage import DeferredActionsStorage

CREATE = {"name": "Probe", "delay": {"minutes": 10}, "sequence": [{"action": "probe.record"}]}


@pytest.mark.parametrize(
    ("policy", "late", "cutoff", "expected"),
    [
        ("execute_within_grace", 15, False, "completed"),
        ("execute_within_grace", 45, False, "missed"),
        ("skip", 15, False, "missed"),
        ("execute", 3600, False, "completed"),
        ("execute", 3600, True, "expired"),
    ],
)
async def test_run_for_end_after_storage_outage(hass, entry, policy, late, cutoff, expected):
    manager = entry.runtime_data.manager
    effects = []
    hass.states.async_set("switch.heater", "off")

    @callback
    def change(call):
        effects.append(call.service)
        hass.states.async_set("switch.heater", call.service.removeprefix("turn_"))

    for service in ("turn_on", "turn_off"):
        hass.services.async_register("switch", service, change)
    result = await hass.services.async_call(
        DOMAIN,
        "run_for",
        {
            "start_action": "switch.turn_on",
            "entity_id": "switch.heater",
            "duration": 120,
            "overdue_policy": policy,
            "overdue_grace": "0:00:30",
        },
        blocking=True,
        return_response=True,
    )
    job_id = result["job"]["id"]
    job = manager.jobs[job_id]
    assert job.overdue_policy == policy and job.overdue_grace == {"seconds": 30}
    due = job.execute_at
    if cutoff:
        await manager.async_update(job_id, valid_until=due + timedelta(minutes=5))
    with (
        patch.object(scheduler, "utc_now", return_value=due),
        patch.object(manager._storage._store, "async_save", side_effect=OSError("disk full")),
        pytest.raises(StorageError),
    ):
        await manager._async_due_callback(due)
    assert manager.jobs[job_id].status == "pending" and effects == ["turn_on"]
    recovered = due + timedelta(seconds=late)
    with patch.object(scheduler, "utc_now", return_value=recovered):
        await manager._async_retry_storage(recovered)
        await manager._async_due_callback(recovered)
        await manager._async_due_callback(recovered)
    assert manager.jobs[job_id].status == expected
    assert effects == (["turn_on", "turn_off"] if expected == "completed" else ["turn_on"])
    saved, _ = await DeferredActionsStorage(hass).async_load()
    assert saved[job_id].status == expected


@pytest.mark.parametrize("failure", [None, OSError("disk full")])
async def test_storage_outage_blocks_queue_and_bounds_retries(hass, entry, recorded, failure):
    manager = entry.runtime_data.manager
    job = await manager.async_create(**CREATE)
    manager.jobs[job["id"]].execute_at = utc_now() - timedelta(seconds=2)
    events = []
    manager.async_subscribe(events.append)
    with patch.object(manager._storage._store, "async_save", side_effect=failure) as write:
        with pytest.raises(StorageError):
            await manager._async_due_callback(utc_now())
        assert manager._retry_delay == 5
        assert manager.jobs[job["id"]].status == "pending"
        assert not events
        assert ir.async_get(hass).async_get_issue(DOMAIN, "storage_unavailable")
        with pytest.raises(StorageError):
            await manager.async_create(**CREATE)
        await hass.async_block_till_done()
        assert write.await_count == 1
        for expected in [10, 20, 40, 80, 160, 300, 300]:
            await manager._async_retry_storage(utc_now())
            assert manager._retry_delay == expected
        assert write.await_count == 8
        assert not recorded
    await manager._async_retry_storage(utc_now())
    await manager._async_due_callback(utc_now())
    await hass.async_block_till_done()
    assert len(recorded) == 1
    assert not ir.async_get(hass).async_get_issue(DOMAIN, "storage_unavailable")
    assert list(manager.jobs) == [job["id"]]


async def test_unconfirmed_create_is_not_reported_or_retained(hass, entry):
    manager = entry.runtime_data.manager
    with patch.object(manager._storage._store, "async_save"):
        with pytest.raises(StorageError):
            await manager.async_create(**CREATE)
        assert not manager.jobs
        assert not await manager.async_unload()
        assert manager.available and manager.scheduler_active
    await manager._async_retry_storage(utc_now())
    assert await DeferredActionsStorage(hass).async_load() == ({}, [])


async def test_recover_completion_without_repeating_action(hass, entry, recorded):
    manager = entry.runtime_data.manager
    job = await manager.async_create(**CREATE)
    events = []
    manager.async_subscribe(lambda event: events.append(event["event"]))
    store = manager._storage._store
    real_save = store.async_save

    async def fail_completion(data):
        if data["jobs"][0]["status"] == "completed":
            raise OSError("read-only")
        await real_save(data)

    with (
        patch.object(store, "async_save", side_effect=fail_completion),
        pytest.raises(StorageError),
    ):
        await manager.async_execute_now(job["id"])
    assert recorded and "job_completed" not in events
    jobs, _ = await DeferredActionsStorage(hass).async_load()
    assert jobs[job["id"]].status == "executing"
    await manager._async_retry_storage(utc_now())
    await manager._async_due_callback(utc_now())
    jobs, _ = await DeferredActionsStorage(hass).async_load()
    assert jobs[job["id"]].status == "completed"
    assert events.count("job_completed") == 1
    assert len(recorded) == 1


async def test_failed_cleanup_and_recovery_publish_no_job_events(hass, entry):
    manager = entry.runtime_data.manager
    job = await manager.async_create(**CREATE, overdue_policy="skip")
    pending = manager.jobs[job["id"]]
    pending.execute_at = utc_now() - timedelta(hours=1)
    events = []
    manager.async_subscribe(events.append)
    with patch.object(manager._storage._store, "async_save"), pytest.raises(StorageError):
        await manager._async_due_callback(utc_now())
    assert manager.jobs[job["id"]].status == "pending"
    await hass.async_block_till_done()
    assert events == [{"event": "storage_health", "storage_healthy": False}]
    await manager._async_retry_storage(utc_now())
    assert events[-1] == {"event": "storage_health", "storage_healthy": True}
    await manager._async_due_callback(utc_now())
    assert manager.jobs[job["id"]].status == "missed"
    events.clear()
    manager.update_options({"history_enabled": False})
    with patch.object(manager._storage._store, "async_save"), pytest.raises(StorageError):
        await manager.async_cleanup_history()
    assert manager.jobs[job["id"]].status == "missed"
    # Health pushes are scheduled after rollback. Drain them before
    # retrying so a late callback cannot observe the next operation.
    await hass.async_block_till_done()
    assert events == [{"event": "storage_health", "storage_healthy": False}]
    await manager._async_retry_storage(utc_now())
    assert events[-1] == {"event": "storage_health", "storage_healthy": True}
    assert await manager.async_cleanup_history() == {"deleted_count": 1}


async def test_storage_health_reaches_live_sensor_and_panel_after_rollback(hass, entry, recorded):
    manager = entry.runtime_data.manager
    pushes = []
    manager.async_subscribe(pushes.append)

    def sensor():
        return next(
            state
            for state in hass.states.async_all("sensor")
            if "storage_healthy" in state.attributes
        )

    assert sensor().state == "0" and sensor().attributes["storage_healthy"]
    with patch.object(manager._storage._store, "async_save", side_effect=OSError("read only")):
        with pytest.raises(StorageError):
            await manager.async_create(**CREATE)
        await hass.async_block_till_done()
        assert sensor().state == "0" and not sensor().attributes["storage_healthy"]
        assert not (await manager.async_read("list", panel=True))["storage_healthy"]
        await manager._async_retry_storage(utc_now())
        assert pushes == [{"event": "storage_health", "storage_healthy": False}]
    await manager._async_retry_storage(utc_now())
    await hass.async_block_till_done()
    assert sensor().state == "0" and sensor().attributes["storage_healthy"]
    assert (await manager.async_read("list", panel=True))["storage_healthy"]
    assert pushes[-1] == {"event": "storage_health", "storage_healthy": True}
    assert not recorded


async def test_io_failure_after_cancelled_write_still_creates_a_repair(hass, entry, recorded):
    manager = entry.runtime_data.manager
    store = manager._storage._store
    with (
        patch.object(store, "async_save", side_effect=asyncio.CancelledError),
        pytest.raises(asyncio.CancelledError),
    ):
        await manager.async_create(**CREATE)
    assert not manager.jobs
    with patch.object(store, "async_save", side_effect=OSError("still read only")):
        await manager._async_retry_storage(utc_now())
    assert ir.async_get(hass).async_get_issue(DOMAIN, "storage_unavailable")
    await manager._async_retry_storage(utc_now())
    assert not ir.async_get(hass).async_get_issue(DOMAIN, "storage_unavailable")
    assert not recorded


async def test_ready_during_an_outage_runs_as_soon_as_storage_recovers(hass, entry, recorded):
    manager = entry.runtime_data.manager
    job = await manager.async_create(
        name="Waiting",
        sequence=[{"action": "probe.record", "target": {"entity_id": "switch.waiting"}}],
        delay={"minutes": 10},
        overdue_policy="execute",
    )
    pending = manager.jobs[job["id"]]
    pending.execute_at = utc_now() - timedelta(seconds=2)
    manager._startup_pending = {pending.id: pending.revision}
    await manager._async_due_callback(utc_now())
    assert pending.id in manager._readiness
    with patch.object(manager._storage._store, "async_save"), pytest.raises(StorageError):
        await manager.async_create(**CREATE)
    hass.states.async_set("switch.waiting", "on")
    await hass.async_block_till_done()
    assert not recorded
    done = asyncio.Event()
    manager.async_subscribe(lambda event: done.set() if event["event"] == "job_completed" else None)
    await manager._async_retry_storage(utc_now())
    async with asyncio.timeout(3):
        await done.wait()
    assert len(recorded) == 1 and pending.status == "completed"

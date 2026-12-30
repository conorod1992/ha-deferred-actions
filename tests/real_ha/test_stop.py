"""HA script interruption should finalize a claim once, without replay."""

import asyncio

import pytest
from homeassistant.core import callback

from custom_components.deferred_actions.const import DOMAIN
from custom_components.deferred_actions.models import ConflictError, utc_now
from custom_components.deferred_actions.storage import DeferredActionsStorage


@pytest.mark.parametrize(
    ("branch", "status"),
    [
        ("error", "failed"),
        ("nested", "failed"),
        ("parallel", "failed"),
        ("normal", "completed"),
        ("unreached", "skipped"),
    ],
)
async def test_script_stop_observes_only_the_executed_branch(hass, entry, recorded, branch, status):
    from homeassistant.helpers.trace import TraceElement, trace_cv

    stop = {"stop": "heater fault", "error": branch != "normal"}
    steps = [stop]
    if branch == "nested":
        steps = [
            {"if": [{"condition": "template", "value_template": "{{ true }}"}], "then": [stop]}
        ]
    if branch == "parallel":
        steps = [{"parallel": [{"sequence": [stop]}, {"sequence": [{"delay": 0}]}]}]
    if branch == "unreached":
        steps.insert(0, {"condition": "template", "value_template": "{{ false }}"})
    manager = entry.runtime_data.manager
    result = await manager.async_create(name="Stop", delay={"minutes": 5}, sequence=steps)
    failures = []
    hass.bus.async_listen(f"{DOMAIN}_job_failed", lambda event: failures.append(event.data))
    caller_step = TraceElement({}, "caller")
    caller_step.set_result(stop="unrelated", error=True)
    caller = {"caller": [caller_step]}
    token = trace_cv.set(caller)
    try:
        outcome = await manager.async_execute_now(result["id"])
        await hass.async_block_till_done()
        assert trace_cv.get() is caller and list(caller) == ["caller"]
    finally:
        trace_cv.reset(token)
    assert outcome["status"] == status
    if status == "failed":
        assert outcome["last_error"] == "heater fault"
        assert [event["job_id"] for event in failures] == [result["id"]]
    else:
        assert not failures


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


async def test_repeated_cancellation_cannot_interrupt_a_finalizer_waiting_for_the_lock(
    hass, entry, recorded, monkeypatch
):
    """Caller stop, timeout and reload can all request cancellation."""
    manager = entry.runtime_data.manager
    job_id, caller, events = await start_delay(hass, manager)
    entered = asyncio.Event()
    finalize = manager._finalize

    async def observe(*args, **kwargs):
        entered.set()
        return await finalize(*args, **kwargs)

    monkeypatch.setattr(manager, "_finalize", observe)
    async with manager._lock:
        caller.cancel()
        async with asyncio.timeout(3):
            await entered.wait()
        for _ in range(3):
            caller.cancel()
            await asyncio.sleep(0)
    with pytest.raises(asyncio.CancelledError):
        await caller
    await hass.async_block_till_done()
    assert manager.jobs[job_id].status == "failed"
    jobs, invalid = await DeferredActionsStorage(hass).async_load()
    assert not invalid and jobs[job_id].status == "failed"
    assert events.count("job_failed") == 1 and "job_completed" not in events
    assert not recorded and not manager._running
    await manager.async_delete(job_id)


async def test_repeated_cancellation_does_not_abandon_an_inflight_store_write(
    hass, entry, recorded, monkeypatch
):
    manager = entry.runtime_data.manager
    entered = asyncio.Event()
    release = asyncio.Event()
    finished = asyncio.Event()
    store = manager._storage._store
    real_save = store.async_save

    async def save(data):
        entered.set()
        await release.wait()
        await real_save(data)
        finished.set()

    monkeypatch.setattr(store, "async_save", save)
    create = asyncio.create_task(
        manager.async_create(
            name="Cancelled create", delay={"hours": 1}, sequence=[{"action": "probe.record"}]
        )
    )
    async with asyncio.timeout(3):
        await entered.wait()
    for _ in range(3):
        create.cancel()
        await asyncio.sleep(0)
    release.set()
    with pytest.raises(asyncio.CancelledError):
        await create
    assert finished.is_set()
    assert not manager.jobs
    await manager._async_retry_storage(utc_now())
    assert await DeferredActionsStorage(hass).async_load() == ({}, [])
    assert not recorded

"""Exercise the brief HA startup window separately from ordinary scheduling."""

import asyncio
from datetime import timedelta

import pytest
from homeassistant.core import callback

from custom_components.deferred_actions.const import CONF_READY_TIMEOUT, DOMAIN
from custom_components.deferred_actions.models import utc_now


@pytest.fixture
def cold(entry, freezer):
    manager = entry.runtime_data.manager
    manager._cold_start = True
    manager._activated_at = utc_now()
    return manager


async def due(manager, sequence, **kwargs):
    result = await manager.async_create(
        name="Startup", delay={"minutes": 5}, sequence=sequence, **kwargs
    )
    job = manager.jobs[result["id"]]
    job.execute_at = utc_now()
    return job


def step(*ids):
    return {"action": "probe.record", "target": {"entity_id": list(ids)}}


@pytest.mark.parametrize("kind", ["pair", "notice", "overdue", "late_service", "notify_service"])
async def test_staggered_startup(hass, cold, recorded, freezer, kind):
    freezer.tick(2)
    sequence = [step("switch.probe", "switch.late")]
    if kind == "notice":
        sequence = [{"action": "probe.record", "data": {"event": "notice"}}, step("switch.late")]
    if kind == "notify_service":
        sequence = [{"action": "late.run"}, step("switch.probe")]
    if kind == "late_service":
        sequence = [
            step("switch.probe"),
            {"action": "late.run", "target": {"entity_id": "switch.probe"}},
        ]
    job = await due(cold, sequence)
    if kind == "overdue":
        job.execute_at -= timedelta(seconds=10)
        cold._startup_pending[job.id] = job.revision
    await cold._async_due_callback(utc_now())
    assert not recorded and job.id in cold._readiness
    done = asyncio.Event()
    cold.async_subscribe(lambda ev: done.set() if ev["event"] == "job_completed" else None)
    freezer.tick(4)
    if kind in ("late_service", "notify_service"):

        @callback
        def late(call):
            recorded.append(call)

        hass.services.async_register("late", "run", late)
    else:
        hass.states.async_set("switch.late", "on")
    async with asyncio.timeout(3):
        await done.wait()
    await cold._async_due_callback(utc_now())
    assert len(recorded) == len(sequence)
    assert job.status == "completed" and not job.terminal_reason
    assert not cold._readiness


@pytest.mark.parametrize("kind", ["skip", "short", "expiry", "zero", "after", "ready", "reload"])
async def test_startup_does_not_consume_short_windows(hass, cold, recorded, freezer, kind):
    if kind == "reload":
        (entry,) = hass.config_entries.async_entries("deferred_actions")
        assert await hass.config_entries.async_reload(entry.entry_id)
        cold = entry.runtime_data.manager
    if kind == "after":
        freezer.tick(60)
    if kind == "zero":
        cold.options[CONF_READY_TIMEOUT] = 0
    if kind == "ready":
        hass.states.async_set("switch.late", "on")
    job = await due(
        cold,
        [step("switch.probe", "switch.late")],
        overdue_policy="skip" if kind == "skip" else "execute_within_grace",
        overdue_grace={"seconds": 5} if kind == "short" else None,
    )
    if kind == "expiry":
        job.valid_until = job.execute_at + timedelta(seconds=20)
    await cold._async_due_callback(utc_now())
    assert len(recorded) == 1 and not cold._readiness


@pytest.mark.parametrize("kind", ["pair", "notice", "reconnect", "stop"])
async def test_partial_execution_requires_a_reached_device_call(hass, entry, recorded, kind):
    manager = entry.runtime_data.manager
    failures = []
    calls = []

    @callback
    def failed(event):
        failures.append(event.data["job_id"])

    @callback
    def turn_off(call):
        calls.append(call)

    @callback
    def reconnect(call):
        hass.states.async_set("switch.dead", "on")

    hass.bus.async_listen(f"{DOMAIN}_job_failed", failed)
    hass.services.async_register("switch", "turn_off", turn_off)
    hass.services.async_register("probe", "reconnect", reconnect)
    hass.states.async_set("switch.dead", "unavailable")
    ids = ["switch.dead", "switch.probe"] if kind == "pair" else ["switch.dead"]
    prefix = {
        "pair": [],
        "notice": [{"action": "probe.record"}],
        "reconnect": [{"action": "probe.reconnect"}],
        "stop": [{"stop": "finished"}],
    }
    job = await due(
        manager, [*prefix[kind], {"action": "switch.turn_off", "target": {"entity_id": ids}}]
    )
    await manager._async_due_callback(utc_now())
    hass.states.async_set("switch.dead", "on")
    await manager._async_due_callback(utc_now())
    await hass.async_block_till_done()
    assert len(calls) == (0 if kind == "stop" else 1)
    assert len(recorded) == (1 if kind == "notice" else 0)
    if kind in ("pair", "notice"):
        assert job.status == "failed" and "switch.dead" in job.last_error
        assert failures == [job.id]
    else:
        assert not failures and job.status == "completed"


@pytest.mark.parametrize("operation", ["edit", "cancel", "reschedule", "manual"])
async def test_settling_revision_and_listener_cleanup(hass, cold, recorded, operation):
    job = await due(cold, [step("switch.probe", "switch.late")])
    await cold._async_due_callback(utc_now())
    assert job.id in cold._readiness
    if operation == "edit":
        done = asyncio.Event()
        cold.async_subscribe(lambda ev: done.set() if ev["event"] == "job_completed" else None)
        await cold.async_update(job.id, sequence=[step("switch.probe")])
        await cold._async_due_callback(utc_now())
        async with asyncio.timeout(3):
            await done.wait()
        assert recorded[0].data["entity_id"] == ["switch.probe"]
    elif operation == "cancel":
        await cold.async_cancel(job.id)
    elif operation == "reschedule":
        await cold.async_reschedule(job.id, delay={"minutes": 10})
    else:
        await cold.async_execute_now(job.id)
    assert not cold._readiness
    hass.states.async_set("switch.late", "on")
    await hass.async_block_till_done()
    await cold._async_due_callback(utc_now() + timedelta(seconds=61))
    assert len(recorded) == (1 if operation in ("edit", "manual") else 0)


async def test_late_window_cannot_be_extended_by_wait(hass, cold, recorded, freezer):
    job = await due(cold, [step("switch.probe", "switch.dead")])
    job.valid_until = utc_now() + timedelta(seconds=70)
    await cold._async_due_callback(utc_now())
    assert job.id in cold._readiness
    freezer.tick(71)
    await cold._async_due_callback(utc_now())
    assert job.status == "expired" and not recorded and not cold._readiness


async def test_wait_ends_at_startup_boundary(hass, cold, freezer, recorded):
    freezer.tick(59)
    job = await due(cold, [step("switch.probe", "switch.dead")])
    await cold._async_due_callback(utc_now())
    assert not recorded
    assert cold._readiness[job.id].deadline == cold._activated_at + timedelta(seconds=60)
    freezer.tick(1)
    await cold._async_due_callback(utc_now())
    assert len(recorded) == 1 and not cold._readiness

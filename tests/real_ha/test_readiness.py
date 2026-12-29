"""Check readiness listeners, grace limits and truthful script outcomes."""

import asyncio
from datetime import timedelta

import pytest
from homeassistant.core import callback
from homeassistant.helpers import device_registry as dr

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


async def test_changing_wait_replaces_deadline_and_zero_releases_it(hass, entry, recorded, freezer):
    manager = entry.runtime_data.manager
    job = await prepare(manager, "missing")
    manager.update_options({"target_ready_timeout": 5})
    now = manager._activated_at
    job.execute_at = now - timedelta(seconds=2)
    manager._startup_pending[job.id] = job.revision
    await manager._async_due_callback(now)
    assert manager._readiness[job.id].deadline == now + timedelta(seconds=5)
    manager.update_options({"target_ready_timeout": 30})
    freezer.move_to(now + timedelta(seconds=6))
    # Simulate delivery of the previously armed timer. It must not be rearmed
    # with a past deadline while the newly configured wait is still in effect.
    await manager._async_due_callback(utc_now())
    assert manager._readiness[job.id].deadline == now + timedelta(seconds=30)
    done = asyncio.Event()
    manager.async_subscribe(lambda ev: done.set() if ev["event"] == "job_failed" else None)
    manager.update_options({"target_ready_timeout": 0})
    async with asyncio.timeout(3):
        await done.wait()
    assert job.status == "failed"
    assert not manager._readiness and not recorded


async def test_grace_cannot_overflow_and_block_other_due_jobs(hass, entry, recorded):
    manager = entry.runtime_data.manager
    waiting = await prepare(manager, "waiting", overdue_grace={"days": 9999999})
    ready = await prepare(manager, "probe")
    for job in manager.jobs.values():
        job.execute_at = utc_now() - timedelta(minutes=5)
        manager._startup_pending[job.id] = job.revision
    await manager._async_due_callback(utc_now())
    assert waiting.id in manager._readiness
    assert ready.status == "completed" and len(recorded) == 1
    await manager.async_cancel(waiting.id)


async def test_wait_state_reaches_subscribers_without_a_revision_change(hass, entry, recorded):
    manager = entry.runtime_data.manager
    waiting = await prepare(manager, "boiler")
    waiting.execute_at = utc_now() - timedelta(seconds=5)
    manager._startup_pending = {waiting.id: waiting.revision}
    changes = []
    manager.async_subscribe(changes.append)
    await manager._async_due_callback(utc_now())
    await manager._async_due_callback(utc_now())
    assert len(changes) == 1
    assert changes[0]["job"]["waiting_for_targets"]
    assert changes[0]["job"]["revision"] == waiting.revision
    assert changes[0]["job"]["status"] == "pending"
    await manager.async_cancel(waiting.id)
    assert not next(item for item in changes if item["event"] == "job_cancelled")["job"][
        "waiting_for_targets"
    ]


@pytest.mark.parametrize(
    "kind", ["device", "missing_device", "payload", "partial", "non_target_data"]
)
async def test_device_services_and_opaque_payloads_are_not_entity_actions(
    hass, entry, recorded, kind
):
    manager = entry.runtime_data.manager
    device = dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id, identifiers={("probe", "bridge")}, name="Bridge"
    )
    step = {"action": "probe.record"}
    if kind == "payload":
        step["data"] = {"entity_id": "switch.archived"}
    elif kind == "non_target_data":
        step["data"] = {"entity_id": "identifier outside HA"}
    else:
        selection = {
            "device": [device.id],
            "missing_device": ["unregistered"],
            "partial": [device.id, "unregistered"],
        }
        step["target"] = {"device_id": selection[kind]}
    result = await manager.async_create(name=kind, sequence=[step], delay={"hours": 1})
    outcome = await manager.async_execute_now(result["id"])
    if kind == "missing_device":
        assert outcome["status"] == "failed" and not recorded
    else:
        assert outcome["status"] == "completed" and len(recorded) == 1
        if "data" in step:
            assert recorded[0].data["entity_id"] == step["data"]["entity_id"]
        else:
            assert device.id in recorded[0].data["device_id"]
        if kind == "partial":
            assert "unavailable" in outcome["terminal_reason"].lower()


async def test_real_entity_service_still_requires_a_matching_entity(hass, entry, recorded):
    manager = entry.runtime_data.manager
    device = dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id, identifiers={("probe", "empty")}, name="No switches"
    )

    async def turn_off(call):
        recorded.append(call)

    hass.services.async_register("switch", "turn_off", turn_off)
    for step in ({"target": {"device_id": device.id}}, {"data": {"entity_id": "switch.missing"}}):
        job = await manager.async_create(
            name="No effect", delay={"hours": 1}, sequence=[{"action": "switch.turn_off", **step}]
        )
        assert (await manager.async_execute_now(job["id"]))["status"] == "failed"
    assert not recorded


@pytest.mark.parametrize("kind", ["rename", "retarget", "new_grace", "reschedule"])
async def test_edit_during_startup_wait_rechecks_the_current_revision(hass, entry, recorded, kind):
    manager = entry.runtime_data.manager
    job = await prepare(manager, "boiler")
    job.execute_at = manager._activated_at - timedelta(seconds=5)
    manager._startup_pending[job.id] = job.revision
    await manager._async_due_callback(utc_now())
    first_deadline = manager._readiness[job.id].deadline
    target = "switch.replacement" if kind == "retarget" else "switch.boiler"
    changes = {
        "rename": {"name": "Still warming up"},
        "retarget": {"sequence": [{"action": "probe.record", "target": {"entity_id": target}}]},
        "new_grace": {"overdue_grace": {"seconds": 20}},
        "reschedule": {"delay": {"hours": 1}},
    }
    updated = await manager.async_update(job.id, expected_revision=job.revision, **changes[kind])
    if kind == "reschedule":
        assert not updated["waiting_for_targets"]
        assert job.id not in manager._startup_pending
        assert job.id not in manager._readiness
        return
    assert updated["waiting_for_targets"]
    await manager._async_due_callback(utc_now())
    assert job.status == "pending" and not recorded
    assert manager._startup_pending[job.id] == job.revision
    expected = (
        job.execute_at + timedelta(seconds=20, microseconds=1)
        if kind == "new_grace"
        else first_deadline
    )
    assert manager._readiness[job.id].deadline == expected
    done = asyncio.Event()
    manager.async_subscribe(lambda ev: done.set() if ev["event"] == "job_completed" else None)
    if kind == "retarget":
        hass.states.async_set("switch.boiler", "on")
        await hass.async_block_till_done()
        assert not recorded
    hass.states.async_set(target, "on")
    async with asyncio.timeout(3):
        await done.wait()
    assert len(recorded) == 1
    assert target in recorded[0].data["entity_id"]
    assert not manager._readiness

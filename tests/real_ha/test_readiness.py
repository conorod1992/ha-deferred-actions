"""Check readiness listeners, grace limits and truthful script outcomes."""

import asyncio
from datetime import timedelta

import pytest
from homeassistant.core import callback
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er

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


@pytest.mark.parametrize("after_start", [1, 4, 3600])
async def test_live_wait_wakes_after_dropout(hass, entry, recorded, freezer, after_start):
    manager = entry.runtime_data.manager
    job = await prepare(manager, "probe")
    job.execute_at = manager._activated_at + timedelta(seconds=after_start)
    freezer.move_to(job.execute_at)
    hass.states.async_set("switch.probe", "unavailable")
    await manager._async_due_callback(utc_now())
    assert job.status == "pending" and not recorded
    wait = manager._readiness[job.id]
    assert wait.deadline == job.execute_at + timedelta(seconds=60)
    freezer.tick(3)
    await manager.async_update(job.id, name="edited")
    await manager._async_due_callback(utc_now())
    assert manager._readiness[job.id].deadline == wait.deadline
    done = asyncio.Event()
    manager.async_subscribe(lambda ev: done.set() if ev["event"] == "job_completed" else None)
    hass.states.async_set("switch.probe", "on")
    async with asyncio.timeout(3):
        await done.wait()
    assert len(recorded) == 1 and not manager._readiness


async def test_live_wait_respects_deadlines_and_releases_listeners(hass, entry, recorded):
    manager = entry.runtime_data.manager
    expired = await prepare(manager, "expired")
    missed = await prepare(manager, "missed", overdue_grace={"seconds": 5})
    skip = await prepare(manager, "skip", overdue_policy="skip")
    cancel = await prepare(manager, "cancel")
    move = await prepare(manager, "move")
    manual = await prepare(manager, "manual")
    for job in manager.jobs.values():
        job.execute_at = utc_now()
    expired.valid_until = utc_now() + timedelta(seconds=4)
    await manager._async_due_callback(utc_now())
    assert len(manager._readiness) == 6
    assert manager._readiness[skip.id].deadline == skip.execute_at + timedelta(
        seconds=2, microseconds=1
    )
    await manager.async_cancel(cancel.id)
    await manager.async_reschedule(move.id, delay={"minutes": 10})
    assert (await manager.async_execute_now(manual.id))["status"] == "failed"
    assert set(manager._readiness) == {expired.id, missed.id, skip.id}
    await manager._async_due_callback(utc_now() + timedelta(seconds=6))
    assert expired.status == "expired" and missed.status == skip.status == "missed"
    assert not recorded and not manager._readiness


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


@pytest.mark.parametrize("window", ["default", "skip", "short", "expiry", "startup"])
async def test_scheduled_partial_targets_run_at_first_opportunity(hass, entry, recorded, window):
    manager = entry.runtime_data.manager
    hass.states.async_set("switch.second", "on")
    hass.states.async_set("switch.away", "unavailable")
    entities = ["switch.probe", "switch.second", "switch.away"]
    result = await manager.async_create(
        name="Partial",
        delay={"minutes": 5},
        sequence=[{"action": "probe.record", "target": {"entity_id": entities}}],
        overdue_policy="skip" if window == "skip" else "execute_within_grace",
        overdue_grace={"seconds": 5} if window == "short" else None,
    )
    job = manager.jobs[result["id"]]
    job.execute_at = utc_now()
    if window == "expiry":
        job.valid_until = job.execute_at + timedelta(seconds=20)
    if window == "startup":
        manager._startup_pending[job.id] = job.revision
    await manager._async_due_callback(utc_now())
    assert job.status == "completed" and "switch.away" in job.terminal_reason
    assert not manager._readiness
    assert set(recorded[0].data["entity_id"]) == set(entities)
    hass.states.async_set("switch.away", "on")
    await manager._async_due_callback(utc_now() + timedelta(minutes=2))
    assert len(recorded) == 1


@pytest.mark.parametrize("blocked_first", [False, True])
async def test_wait_only_for_leading_action(hass, entry, recorded, blocked_first):
    manager = entry.runtime_data.manager
    ids = ["switch.probe", "switch.late"]
    if blocked_first:
        ids.reverse()
    result = await manager.async_create(
        name="Ordered",
        delay={"minutes": 5},
        sequence=[{"action": "probe.record", "target": {"entity_id": key}} for key in ids],
    )
    job = manager.jobs[result["id"]]
    job.execute_at = utc_now()
    await manager._async_due_callback(utc_now())
    if blocked_first:
        assert not recorded and job.id in manager._readiness
        done = asyncio.Event()
        manager.async_subscribe(lambda ev: done.set() if ev["event"] == "job_completed" else None)
        hass.states.async_set("switch.late", "on")
        async with asyncio.timeout(3):
            await done.wait()
    assert job.status == "completed"
    assert [call.data["entity_id"] for call in recorded] == [[key] for key in ids]


async def test_first_available_entity_releases_wait_once(hass, entry, recorded):
    manager = entry.runtime_data.manager
    result = await manager.async_create(
        name="Partial wake",
        delay={"minutes": 5},
        sequence=[
            {"action": "probe.record", "enabled": False},
            {"action": "probe.record", "target": {"entity_id": ["switch.one", "switch.two"]}},
        ],
    )
    job = manager.jobs[result["id"]]
    job.execute_at = utc_now()
    await manager._async_due_callback(utc_now())
    assert job.id in manager._readiness and not recorded
    done = asyncio.Event()
    manager.async_subscribe(lambda ev: done.set() if ev["event"] == "job_completed" else None)
    hass.states.async_set("switch.two", "on")
    async with asyncio.timeout(3):
        await done.wait()
    assert not manager._readiness and "switch.one" in job.terminal_reason
    hass.states.async_set("switch.one", "on")
    await manager._async_due_callback(utc_now())
    assert len(recorded) == 1


async def test_partial_wakeup_requires_a_registered_service(hass, entry, recorded):
    manager = entry.runtime_data.manager
    target = {"entity_id": ["switch.one", "switch.two"]}
    result = await manager.async_create(
        name="Waking", delay={"minutes": 5}, sequence=[{"action": "late.run", "target": target}]
    )
    job = manager.jobs[result["id"]]
    job.execute_at = utc_now()
    hass.states.async_set("switch.one", "on")
    await manager._async_due_callback(utc_now())
    assert job.id in manager._readiness
    done = asyncio.Event()
    manager.async_subscribe(lambda ev: done.set() if ev["event"] == "job_completed" else None)

    async def record(call):
        recorded.append(call)

    hass.services.async_register("late", "run", record)
    async with asyncio.timeout(3):
        await done.wait()
    assert len(recorded) == 1 and not manager._readiness
    assert "switch.two" in job.terminal_reason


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


@pytest.mark.parametrize("recovered", [True, False])
@pytest.mark.parametrize("target_kind", ["area", "registry_id", "late_service"])
async def test_wait_wakes_for_registry_or_service_without_an_old_entity_state_change(
    hass, entry, recorded, target_kind, recovered
):
    manager = entry.runtime_data.manager
    registry = er.async_get(hass)
    area = ar.async_get(hass).async_create("Workshop")
    entity = registry.async_get_or_create("switch", "probe", "tool", suggested_object_id="tool")
    hass.states.async_set("switch.tool", "on")
    targets = {
        "area": {"area_id": area.id},
        "registry_id": {"entity_id": entity.id},
        "late_service": {"entity_id": "switch.tool"},
    }

    async def turn_off(call):
        recorded.append(call)

    if target_kind == "registry_id":
        hass.states.async_set("switch.tool", "unavailable")
    if target_kind != "late_service":
        hass.services.async_register("switch", "turn_off", turn_off)
    await hass.async_block_till_done()
    job = await manager.async_create(
        name="Workshop timer",
        sequence=[{"action": "switch.turn_off", "target": targets[target_kind]}],
        delay={"minutes": 5},
        overdue_policy="execute",
    )
    pending = manager.jobs[job["id"]]
    pending.execute_at = utc_now() - timedelta(seconds=5)
    if recovered:
        manager._startup_pending[pending.id] = pending.revision
    completed = asyncio.Event()
    manager.async_subscribe(lambda ev: completed.set() if ev["event"] == "job_completed" else None)
    await manager._async_due_callback(utc_now())
    assert pending.id in manager._readiness
    assert pending.status == "pending" and not recorded
    if target_kind == "area":
        registry.async_update_entity(entity.entity_id, area_id=area.id)
    elif target_kind == "registry_id":
        registry.async_update_entity(entity.entity_id, new_entity_id="switch.ready")
        hass.states.async_set("switch.ready", "on")
    else:
        hass.services.async_register("switch", "turn_off", turn_off)
    async with asyncio.timeout(3):
        await completed.wait()
    assert pending.status == "completed" and len(recorded) == 1
    assert not manager._readiness


@pytest.mark.parametrize("release", ["cancel", "timeout", "unload"])
async def test_readiness_watchers_are_removed_on_every_exit(hass, entry, recorded, release):
    from homeassistant.const import EVENT_SERVICE_REGISTERED

    manager = entry.runtime_data.manager
    job = await manager.async_create(
        name="Wait for registry",
        sequence=[{"action": "switch.turn_off", "target": {"area_id": "not_yet_loaded"}}],
        delay={"minutes": 10},
        overdue_policy="execute",
    )
    pending = manager.jobs[job["id"]]
    pending.execute_at = utc_now() - timedelta(seconds=5)
    manager._startup_pending[pending.id] = pending.revision

    def listener_counts():
        counts = hass.bus.async_listeners()
        return [
            counts.get(key, 0)
            for key in (
                er.EVENT_ENTITY_REGISTRY_UPDATED,
                ar.EVENT_AREA_REGISTRY_UPDATED,
                dr.EVENT_DEVICE_REGISTRY_UPDATED,
                EVENT_SERVICE_REGISTERED,
            )
        ]

    before = listener_counts()
    await manager._async_due_callback(utc_now())
    assert listener_counts() == [n + 1 for n in before]
    for _ in range(3):
        manager._readiness[pending.id].recheck = True
        await manager._async_due_callback(utc_now())
        assert listener_counts() == [n + 1 for n in before]
    if release == "cancel":
        await manager.async_cancel(pending.id)
    elif release == "timeout":
        await manager._async_due_callback(utc_now() + timedelta(seconds=65))
        assert pending.status == "failed"
    else:
        assert await manager.async_unload()
    assert listener_counts() == before and not manager._readiness
    assert not recorded


@pytest.mark.parametrize("kind", ["data", "data_template", "payload"])
async def test_wait_for_late_service_before_interpreting_its_data(hass, entry, recorded, kind):
    from homeassistant.setup import async_setup_component

    manager = entry.runtime_data.manager
    if kind == "payload":
        step = {"action": "late.report", "data": {"entity_id": "sensor.removed"}}
    else:
        step = {
            "action": "input_number.set_value",
            kind: {"entity_id": "input_number.volume", "value": 7},
        }
    job = await manager.async_create(
        name="Late service", sequence=[step], delay={"minutes": 10}, overdue_policy="execute"
    )
    pending = manager.jobs[job["id"]]
    pending.execute_at = utc_now() - timedelta(seconds=5)
    manager._startup_pending[pending.id] = pending.revision
    completed = asyncio.Event()
    manager.async_subscribe(lambda ev: completed.set() if ev["event"] == "job_completed" else None)
    await manager._async_due_callback(utc_now())
    assert pending.status == "pending" and pending.id in manager._readiness
    if kind == "payload":

        async def report(call):
            recorded.append(call)

        hass.services.async_register("late", "report", report)
    else:
        assert await async_setup_component(
            hass, "input_number", {"input_number": {"volume": {"min": 0, "max": 10}}}
        )
    async with asyncio.timeout(5):
        await completed.wait()
    assert pending.status == "completed" and not pending.terminal_reason
    if kind == "payload":
        assert len(recorded) == 1 and recorded[0].data["entity_id"] == "sensor.removed"
    else:
        assert float(hass.states.get("input_number.volume").state) == 7
    assert not manager._readiness

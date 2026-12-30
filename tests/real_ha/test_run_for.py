"""Check paired operations at the HA service and disk boundaries."""

import asyncio

import pytest
from homeassistant.core import SupportsResponse, callback
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er

from custom_components.deferred_actions import run_for, services, storage
from custom_components.deferred_actions.const import DOMAIN
from custom_components.deferred_actions.models import utc_now
from custom_components.deferred_actions.storage import DeferredActionsStorage


async def run(hass, data, target=None):
    return await hass.services.async_call(
        DOMAIN, "run_for", data, blocking=True, return_response=True, target=target
    )


@pytest.fixture
def switches(hass):
    effects = []
    hass.states.async_set("switch.heater", "off")

    @callback
    def change(call):
        effects.append(call.service)
        for entity in call.data["entity_id"]:
            hass.states.async_set(entity, "on" if call.service == "turn_on" else "off")

    hass.services.async_register("switch", "turn_on", change)
    hass.services.async_register("switch", "turn_off", change)
    return effects


@pytest.mark.parametrize("kind", ["area_id", "device_id", "entity_id"])
async def test_fixed_target_membership(hass, entry, switches, kind):
    area = ar.async_get(hass).async_create("Kitchen")
    devices = dr.async_get(hass)
    device = devices.async_get_or_create(
        config_entry_id=entry.entry_id, identifiers={("probe", "heater")}, name="Heater"
    )
    devices.async_update_device(device.id, area_id=area.id)
    entities = er.async_get(hass)
    entity = entities.async_get_or_create(
        "switch", "probe", "heater", suggested_object_id="heater", device_id=device.id
    )
    hass.states.async_set(entity.entity_id, "off")
    value = {"area_id": area.id, "device_id": device.id, "entity_id": entity.entity_id}[kind]
    result = await run(
        hass, {"duration": {"minutes": 30}, "start_action": "switch.turn_on"}, {kind: value}
    )
    job = result["job"]
    assert switches == ["turn_on"]
    assert job["sequence"] == [
        {"action": "switch.turn_off", "target": {"entity_id": [entity.entity_id]}}
    ]
    devices.async_update_device(device.id, area_id=None)
    await entry.runtime_data.manager.async_execute_now(job["id"])
    assert switches == ["turn_on", "turn_off"]


@pytest.mark.parametrize("flat", [False, True])
async def test_freeze_both_halves_after_exclusion(hass, entry, switches, flat):
    registry = er.async_get(hass)
    spared = registry.async_get_or_create("switch", "probe", "second", suggested_object_id="second")
    hass.states.async_set(spared.entity_id, "off")
    target = {
        "entity_id": ["switch.heater", spared.entity_id],
        "exclude": {"entity_id": [spared.id], "area_id": []},
    }
    data = {"duration": 120, "start_action": "switch.turn_on"}
    if flat:
        result = await run(hass, data, target)
    else:
        result = await run(hass, {**data, "target": target})
    job = result["job"]
    assert switches == ["turn_on"]
    assert hass.states.is_state(spared.entity_id, "off")
    assert job["sequence"][0]["target"] == {"entity_id": ["switch.heater"]}
    hass.states.async_set(spared.entity_id, "on")
    await entry.runtime_data.manager.async_execute_now(job["id"])
    assert switches == ["turn_on", "turn_off"]
    assert hass.states.is_state(spared.entity_id, "on")


@pytest.mark.parametrize("nested", [False, True])
async def test_unresolved_excluded_group_cannot_widen_selection(hass, entry, switches, nested):
    hass.states.async_set("group.exempt", "unavailable")
    if nested:
        hass.states.async_set("group.outer", "off", {"entity_id": ["group.exempt"]})
    hass.states.async_set("switch.spare", "off")
    with pytest.raises(ServiceValidationError):
        await run(
            hass,
            {"duration": 120, "start_action": "switch.turn_on"},
            {
                "entity_id": ["switch.heater", "switch.spare"],
                "exclude": {
                    "entity_id": ["group.outer" if nested else "group.exempt", "switch.spare"]
                },
            },
        )
    assert not switches


@pytest.mark.parametrize("exclude_group", [True, False])
async def test_freeze_group_members_before_subtracting_exclusions(
    hass, entry, switches, exclude_group
):
    hass.states.async_set("switch.spare", "off")
    members = ["switch.heater", "switch.spare"]
    hass.states.async_set("group.room", "off", {"entity_id": members})
    hass.states.async_set("group.exempt", "off", {"entity_id": ["switch.spare"]})
    timer = await run(
        hass,
        {
            "duration": 120,
            "start_action": "switch.turn_on",
            "target": {
                "entity_id": members if exclude_group else "group.room",
                "exclude": {"entity_id": "group.exempt" if exclude_group else "switch.spare"},
            },
        },
    )
    assert timer["job"]["sequence"][0]["target"] == {"entity_id": ["switch.heater"]}
    assert hass.states.is_state("switch.spare", "off")
    hass.states.async_set("group.room", "on", {"entity_id": ["switch.spare"]})
    hass.states.async_set("switch.spare", "on")
    await entry.runtime_data.manager.async_execute_now(timer["job"]["id"])
    assert hass.states.is_state("switch.spare", "on")
    assert hass.states.is_state("switch.heater", "off")
    assert switches == ["turn_on", "turn_off"]


async def test_panel_choices_follow_registry_features_and_exclusions(
    hass, entry, switches, hass_ws_client
):
    area = ar.async_get(hass).async_create("Kitchen")
    registry = er.async_get(hass)
    for domain, name in [("switch", "relay"), ("cover", "blind")]:
        entity = registry.async_get_or_create(domain, "probe", name, suggested_object_id=name)
        registry.async_update_entity(entity.entity_id, area_id=area.id)
    hass.states.async_set("switch.relay", "off")
    hass.states.async_set("cover.blind", "closed", {"supported_features": 1})
    hass.services.async_register("cover", "open_cover", lambda _: None)
    hass.services.async_register("cover", "close_cover", lambda _: None)
    client = await hass_ws_client(hass)

    async def options(index, target):
        await client.send_json(
            {"id": index, "type": f"{DOMAIN}/run_for_options", "data": {"target": target}}
        )
        return (await client.receive_json())["result"]

    heater = {"start": "switch.turn_on", "end": "switch.turn_off", "entities": ["switch.relay"]}
    blind = {"start": "cover.open_cover", "end": "cover.close_cover", "entities": ["cover.blind"]}
    assert await options(1, {"area_id": area.id}) == [heater]
    hass.states.async_set("cover.blind", "closed", {"supported_features": 3})
    assert await options(2, {"area_id": area.id}) == [heater, blind]
    assert await options(3, {"area_id": area.id, "exclude": {"entity_id": "cover.blind"}}) == [
        heater
    ]
    assert await options(4, {"entity_id": ["switch.relay", "cover.blind"]}) == []
    hass.services.async_remove("switch", "turn_off")
    assert await options(5, {"area_id": area.id}) == [blind]
    assert not switches and not entry.runtime_data.manager.jobs
    await client.close()


@pytest.mark.parametrize("start,end", run_for._EXPLICIT_PAIRS.items())
async def test_panel_requires_both_features_and_revalidates_preview(hass, entry, start, end):
    domain, _, service = start.partition(".")
    entity = f"{domain}.test"
    target = {"entity_id": entity}
    flags = int(run_for._PAIR_FEATURES[domain])
    effects = []

    @callback
    def change(call):
        effects.append(call.service)

    hass.services.async_register(domain, service, change)
    hass.states.async_set(entity, "off", {"supported_features": flags})
    assert not run_for.panel_options(hass, target)
    hass.services.async_register(domain, end.split(".")[1], change)
    assert run_for.panel_options(hass, target) == [
        {"start": start, "end": end, "entities": [entity], "explicit": True}
    ]
    data = {"start_action": start, "end_action": end, "duration": 120, "panel_entities": [entity]}
    for unsupported in (None, flags & (flags - 1)):
        hass.states.async_set(entity, "off", {"supported_features": unsupported})
        assert not run_for.panel_options(hass, target)
        with pytest.raises(ServiceValidationError):
            await run(hass, {**data, "target": target})
    hass.states.async_set(entity, "off", {"supported_features": flags})
    with pytest.raises(ServiceValidationError):
        await run(hass, {**data, "target": target, "panel_entities": ["switch.other"]})
    assert not effects
    job = (await run(hass, {**data, "target": target}))["job"]
    assert start not in run_for.INVERSE_ACTIONS
    assert (await entry.runtime_data.manager.async_execute_now(job["id"]))["status"] == "completed"
    assert effects == [service, end.split(".")[1]]


@pytest.mark.parametrize("interrupt", ["cancel", "fail_both"])
async def test_combined_interruption_and_errors(hass, entry, interrupt):
    reached = asyncio.Event()
    effects = []

    async def change(call):
        entity = call.data["entity_id"][0]
        effects.append((entity, call.service))
        hass.states.async_set(entity, call.service.removeprefix("turn_"))
        if call.service == "turn_off" and interrupt == "fail_both":
            raise HomeAssistantError(f"offline {entity}")
        if interrupt == "cancel" and entity == "switch.b" and call.service == "turn_on":
            reached.set()
            await asyncio.Event().wait()

    entities = ["light.a", "switch.b"]
    for entity in entities:
        hass.states.async_set(entity, "off")
        for service in ("turn_on", "turn_off"):
            hass.services.async_register(entity.split(".")[0], service, change)
    data = {
        "target": {"entity_id": entities},
        "panel_entities": entities,
        "start_action": "combined.turn_on",
        "end_action": "combined.turn_off",
        "duration": 120,
    }
    manager = entry.runtime_data.manager
    async with asyncio.timeout(5):
        if interrupt == "cancel":
            pending = asyncio.create_task(run(hass, data))
            await reached.wait()
            pending.cancel()
            with pytest.raises(asyncio.CancelledError):
                await pending
            assert not manager._start_intents and not manager.jobs
        else:
            job = (await run(hass, data))["job"]
            result = await manager.async_execute_now(job["id"])
            assert result["status"] == "failed"
            for entity in entities:
                assert entity in result["last_error"]
    for entity in entities:
        assert effects.count((entity, "turn_off")) == 1


@pytest.mark.parametrize(
    "kind", ["normal", "fail", "edit", "cancel", "offline", "settle", "cancel_wait"]
)
async def test_combined_panel_timer(hass, entry, switches, recorded, kind):
    hass.states.async_set("light.desk", "off")
    hass.states.async_set("switch.spare", "off")
    calls = []

    @callback
    def light(call):
        calls.append(call.service)
        if kind in ("fail", "edit") and call.service == "turn_off":
            raise HomeAssistantError("lamp error")
        hass.states.async_set("light.desk", call.service.removeprefix("turn_"))

    for service in ("turn_on", "turn_off"):
        hass.services.async_register("light", service, light)
    target = {
        "entity_id": ["switch.heater", "light.desk", "switch.spare"],
        "exclude": {"entity_id": "switch.spare"},
    }
    (option,) = run_for.panel_options(hass, target)
    assert option["combined"] and option["entities"] == ["light.desk", "switch.heater"]
    data = {
        "target": target,
        "panel_entities": option["entities"],
        "start_action": option["start"],
        "end_action": option["end"],
        "duration": 120,
    }
    with pytest.raises(ServiceValidationError):
        await run(hass, {**data, "target": {"entity_id": target["entity_id"]}})
    assert not calls and not switches
    job = (await run(hass, data))["job"]
    assert calls == switches == ["turn_on"]
    assert hass.states.is_state("switch.spare", "off")
    assert await hass.config_entries.async_reload(entry.entry_id)
    manager = entry.runtime_data.manager
    saved = manager.jobs[job["id"]]
    assert saved.combined_end
    if kind == "edit":
        await manager.async_update(saved.id, sequence=[*saved.sequence, {"action": "probe.record"}])
        assert not manager.jobs[saved.id].combined_end
    if kind == "cancel":
        await manager.async_cancel(saved.id)
        assert saved.status == "cancelled" and calls == switches == ["turn_on"]
        return
    if kind == "offline":
        hass.services.async_remove("light", "turn_off")
    if kind in ("settle", "cancel_wait"):
        manager._cold_start = True
        hass.states.async_set("light.desk", "unavailable")
        saved.execute_at = utc_now()
        await manager._async_due_callback(utc_now())
        assert saved.id in manager._readiness and switches == calls == ["turn_on"]
        done = asyncio.Event()
        manager.async_subscribe(lambda ev: done.set() if ev["event"] == "job_completed" else None)
        if kind == "cancel_wait":
            await manager.async_cancel(saved.id)
        hass.states.async_set("light.desk", "on")
        if kind == "settle":
            async with asyncio.timeout(3):
                await done.wait()
            assert switches == calls == ["turn_on", "turn_off"]
        else:
            await hass.async_block_till_done()
            await manager._async_due_callback(utc_now())
            assert switches == calls == ["turn_on"] and saved.status == "cancelled"
        assert not manager._readiness
        return
    saved.execute_at = utc_now()
    await manager._async_due_callback(utc_now())
    assert saved.status == ("completed" if kind == "normal" else "failed")
    assert not recorded
    assert switches == (["turn_on"] if kind == "edit" else ["turn_on", "turn_off"])
    assert calls == (["turn_on"] if kind == "offline" else ["turn_on", "turn_off"])
    assert hass.states.is_state("switch.spare", "off")


async def test_refuse_empty_or_unsafe_target(hass, entry, switches):
    for target in (
        {},
        {"entity_id": []},
        {"entity_id": "all"},
        {"area_id": "nonexistent"},
        {"device_id": "missing"},
        {"entity_id": "light.wrong_domain"},
        {"exclude": {"entity_id": "switch.heater"}},
        {"entity_id": "switch.heater", "exclude": {"entity_id": "switch.heater"}},
        {"entity_id": "switch.heater", "exclude": {"area_id": "typo"}},
        {"entity_id": "switch.heater", "exclude": {"entity_id": "switch.typo"}},
        {"entity_id": "switch.heater", "exclude": {"entity_id": "{{ unknown }}"}},
        {"entity_id": "switch.heater", "exclude": {"exclude": {}}},
        {"entity_id": "switch.heater", "exclude": "wrong"},
    ):
        with pytest.raises(ServiceValidationError):
            await run(
                hass,
                {"duration": {"minutes": 10}, "start_action": "switch.turn_on", "target": target},
            )
    assert not switches


def pair():
    return {
        "duration": {"minutes": 15},
        "job_key": "heater",
        "conflict_mode": "reject_same_key",
        "start_sequence": [
            {"action": "switch.turn_on", "target": {"entity_id": "switch.heater"}},
            {"action": "probe.fail"},
        ],
        "end_sequence": [{"action": "switch.turn_off", "target": {"entity_id": "switch.heater"}}],
    }


@pytest.mark.parametrize("field", ["data", "data_template"])
async def test_cannot_hide_exclusions_in_paired_payload(hass, entry, switches, field):
    data = pair()
    data["end_sequence"][0][field] = {"exclude": {"entity_id": "switch.heater"}}
    with pytest.raises(ServiceValidationError, match="selectors"):
        await run(hass, data)
    assert not switches


@pytest.mark.parametrize("fails", [False, True])
async def test_partial_start_and_failed_compensation(hass, entry, switches, fails):
    async def fail(call):
        raise HomeAssistantError("injected failure")

    hass.services.async_register("probe", "fail", fail)
    if fails:
        hass.services.async_register("switch", "turn_off", fail)
    with pytest.raises(HomeAssistantError, match="injected failure"):
        await run(hass, pair())
    manager = entry.runtime_data.manager
    assert not manager._create_reservations
    assert not manager._start_intents
    jobs, _ = await DeferredActionsStorage(hass).async_load()
    if fails:
        (failed,) = jobs.values()
        assert failed.status == "failed" and failed.linkage["phase"] == "review"
        assert failed.last_error
    else:
        assert not jobs and switches == ["turn_on", "turn_off"]
        assert hass.states.is_state("switch.heater", "off")


@pytest.mark.parametrize("fails", [False, True])
@pytest.mark.parametrize("interruptions", [1, 2])
async def test_cancelled_settlement_preserves_start_error_and_failure_event(
    hass, entry, switches, monkeypatch, fails, interruptions
):
    manager = entry.runtime_data.manager
    store = manager._storage._store
    save = store.async_save
    events = []
    manager.async_subscribe(lambda event: events.append(event["event"]))
    cancelled = 0

    async def interrupt_settlement(snapshot):
        nonlocal cancelled
        if not manager._start_intents and cancelled < interruptions:
            cancelled += 1
            raise asyncio.CancelledError
        await save(snapshot)

    async def fail_start(call):
        raise HomeAssistantError("start failed after dispatch")

    async def fail_off(call):
        switches.append(call.service)
        raise HomeAssistantError("turn-off failed")

    monkeypatch.setattr(store, "async_save", interrupt_settlement)
    hass.services.async_register("probe", "fail", fail_start)
    if fails:
        hass.services.async_register("switch", "turn_off", fail_off)
    with pytest.raises(HomeAssistantError, match="start failed after dispatch"):
        await run(hass, pair())
    assert cancelled == interruptions
    if interruptions == 2:
        assert manager._retry_delay and "job_failed" not in events
        await manager._async_retry_storage(utc_now())
    assert not manager._retry_delay and not manager._start_intents
    assert switches == ["turn_on", "turn_off"]
    jobs, rejected = await DeferredActionsStorage(hass).async_load()
    assert not rejected
    if fails:
        (job,) = jobs.values()
        assert job.status == "failed" and job.linkage["phase"] == "review"
        assert events.count("job_failed") == 1
    else:
        assert not jobs and "job_failed" not in events


@pytest.mark.parametrize("delay", [0.1, 0.3, 2, None])
async def test_recovery_waits_for_every_state_report_once(
    hass, entry, switches, monkeypatch, delay
):
    async def fail(call):
        raise HomeAssistantError("after both effects")

    async def delayed_off(call):
        switches.append(call.service)
        hass.states.async_set("switch.heater", "off")
        if delay is not None:
            hass.loop.call_later(delay, hass.states.async_set, "switch.pump", "off")

    if delay is None:
        monkeypatch.setattr(run_for, "OFF_CONFIRMATION_SECONDS", 0.05)
    hass.services.async_register("probe", "fail", fail)
    hass.services.async_register("switch", "turn_off", delayed_off)
    hass.states.async_set("switch.pump", "off")
    data = pair()
    for key in ("start_sequence", "end_sequence"):
        data[key][0]["target"]["entity_id"] = ["switch.heater", "switch.pump"]
    with pytest.raises(HomeAssistantError, match="after both effects"):
        await run(hass, data)
    assert switches == ["turn_on", "turn_off"]
    jobs, rejected = await DeferredActionsStorage(hass).async_load()
    assert not rejected
    if delay is None:
        (failed,) = jobs.values()
        assert failed.status == "failed"
    else:
        assert not jobs and hass.states.is_state("switch.pump", "off")


async def test_cancelling_confirmation_removes_listener(hass, entry, monkeypatch):
    register = run_for.async_track_state_change_event
    removed = []

    def track(*args):
        undo = register(*args)

        def detach():
            removed.append(True)
            undo()

        return detach

    monkeypatch.setattr(run_for, "async_track_state_change_event", track)
    task = asyncio.create_task(
        run_for.async_confirm_off(hass, [{"target": {"entity_id": ["switch.heater"]}}])
    )
    await asyncio.sleep(0)
    task.cancel()
    with pytest.raises(asyncio.CancelledError):
        await task
    assert removed == [True]


@pytest.mark.parametrize(
    "delay, during_report", [(0, None), (0.3, None), (0.3, "reload"), (0.3, "stop")]
)
async def test_journal_before_first_effect_and_recover_after_crash(
    hass, entry, switches, recorded, delay, during_report, monkeypatch
):
    manager = entry.runtime_data.manager
    confirming = asyncio.Event()
    reported = asyncio.Event()

    async def confirm(instance, sequence):
        confirming.set()
        return await run_for.async_confirm_off(instance, sequence)

    monkeypatch.setattr("custom_components.deferred_actions.manager.async_confirm_off", confirm)

    async def snapshot(call):
        stored, _ = await DeferredActionsStorage(hass).async_load()
        (intent,) = stored.values()
        assert intent.linkage["phase"] == "starting" and intent.status == "executing"
        assert intent.execute_at
        snapshots.update(stored)
        hass.states.async_set("switch.heater", "on")

    snapshots = {}
    hass.services.async_register("switch", "turn_on", snapshot)
    if delay:

        def report():
            hass.states.async_set("switch.heater", "off")
            reported.set()

        async def late(call):
            switches.append(call.service)
            hass.loop.call_later(delay, report)

        hass.services.async_register("switch", "turn_off", late)
    data = pair()
    data["start_sequence"].pop()
    result = await run(hass, data)
    assert not manager._start_intents
    job_id = result["job"]["id"]
    # Restore the exact durable snapshot captured before the first side effect.
    # This represents a process lost before it could arm the end timer.
    await manager._storage.async_save(snapshots)
    done = asyncio.Event()

    @callback
    def completed(event):
        if event.data["job_id"] == job_id:
            done.set()

    outcome = "cancelled" if during_report == "stop" else "completed"
    hass.bus.async_listen(f"{DOMAIN}_job_{outcome}", completed)
    assert await hass.config_entries.async_reload(entry.entry_id)
    async with asyncio.timeout(5):
        if during_report:
            await confirming.wait()
            if during_report == "reload":
                assert await hass.config_entries.async_reload(entry.entry_id)
            else:
                await entry.runtime_data.manager.async_stop(job_id)
                await reported.wait()
            assert entry.runtime_data.manager.jobs[job_id].status == outcome
        await done.wait()
    assert switches == ["turn_off"]
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    assert switches == ["turn_off"]


async def test_custom_script_not_replayed_on_uncertain_start(hass, entry, recorded):
    manager = entry.runtime_data.manager
    prepared = await manager.async_prepare_create(
        name="Unsafe",
        delay={"minutes": 5},
        sequence=[{"action": "probe.record"}],
        linkage={"operation": "run_for"},
    )
    await manager.async_record_start(prepared, [])
    assert await hass.config_entries.async_reload(entry.entry_id)
    manager = entry.runtime_data.manager
    await manager._async_due_callback(prepared.job.created_at)
    job = manager.jobs[prepared.job.id]
    assert job.status == "failed" and "Check the target" in job.last_error
    assert not recorded


@pytest.mark.parametrize("separate_end", [False, True])
async def test_multiple_pairs_are_compensated_after_a_late_failure(
    hass, entry, switches, separate_end
):
    async def fail(call):
        raise HomeAssistantError("after both effects")

    hass.services.async_register("probe", "fail", fail)
    hass.states.async_set("switch.pump", "off")
    data = pair()
    data["start_sequence"].insert(
        1, {"action": "switch.turn_on", "target": {"entity_id": "switch.pump"}}
    )
    if separate_end:
        data["end_sequence"].append(
            {"action": "switch.turn_off", "target": {"entity_id": "switch.pump"}}
        )
    else:
        data["end_sequence"][0]["target"]["entity_id"] = ["switch.heater", "switch.pump"]
    with pytest.raises(HomeAssistantError, match="after both effects"):
        await run(hass, data)
    assert hass.states.is_state("switch.pump", "off")
    assert hass.states.is_state("switch.heater", "off")
    assert not entry.runtime_data.manager.jobs


async def test_incomplete_compensation_keeps_review_record(hass, entry, switches):
    async def fail(call):
        raise HomeAssistantError("after both effects")

    hass.services.async_register("probe", "fail", fail)
    hass.states.async_set("switch.pump", "unknown")
    data = pair()
    for key in ("start_sequence", "end_sequence"):
        data[key][0]["target"]["entity_id"] = ["switch.heater", "switch.pump"]
    with pytest.raises(HomeAssistantError, match="after both effects"):
        await run(hass, data)
    assert hass.states.is_state("switch.heater", "off")
    assert hass.states.is_state("switch.pump", "on")
    (failed,) = entry.runtime_data.manager.jobs.values()
    assert failed.status == "failed" and failed.linkage["phase"] == "review"
    jobs, invalid = await DeferredActionsStorage(hass).async_load()
    assert not invalid and jobs[failed.id].status == "failed"


@pytest.mark.parametrize("offline_at_start", [False, True])
async def test_partial_run_for_end_with_skip_never_strands_available_lights(
    hass, entry, offline_at_start
):
    manager = entry.runtime_data.manager
    bulbs = ["light.one", "light.two", "light.dead"]
    calls = []

    @callback
    def change(call):
        calls.append(call.service)
        for entity in call.data["entity_id"]:
            if not hass.states.is_state(entity, "unavailable"):
                hass.states.async_set(entity, "on" if call.service == "turn_on" else "off")

    for service in ("turn_on", "turn_off"):
        hass.services.async_register("light", service, change)
    for bulb in bulbs:
        hass.states.async_set(bulb, "off")
    if offline_at_start:
        hass.states.async_set("light.dead", "unavailable")
    result = await run(
        hass,
        {"duration": 120, "start_action": "light.turn_on", "overdue_policy": "skip"},
        {"entity_id": bulbs},
    )
    assert all(hass.states.is_state(bulb, "on") for bulb in bulbs[:2])
    hass.states.async_set("light.dead", "unavailable")
    job = manager.jobs[result["job"]["id"]]
    job.execute_at = utc_now()
    await manager._async_due_callback(utc_now())
    assert all(hass.states.is_state(bulb, "off") for bulb in bulbs[:2])
    assert job.status == "failed" and "light.dead" in job.last_error
    hass.states.async_set("light.dead", "on")
    await manager._async_due_callback(utc_now())
    assert calls == ["turn_on", "turn_off"]


async def test_recovery_dispatches_available_domain_despite_first_offline(
    hass, entry, switches, monkeypatch
):
    manager = entry.runtime_data.manager
    activate = type(manager).async_activate

    @callback
    def cold_activate(self, instance):
        self._cold_start = True
        activate(self, instance)

    monkeypatch.setattr(type(manager), "async_activate", cold_activate)
    hass.states.async_set("light.dead", "unavailable")
    hass.states.async_set("switch.heater", "on")
    end = [
        {"action": "light.turn_off", "target": {"entity_id": ["light.dead"]}},
        {"action": "switch.turn_off", "target": {"entity_id": ["switch.heater"]}},
    ]
    prepared = await manager.async_prepare_create(
        name="Interrupted", delay={"minutes": 5}, sequence=end, linkage={"operation": "run_for"}
    )
    await manager.async_record_start(prepared, end)
    failed = asyncio.Event()

    @callback
    def on_failed(event):
        if event.data["job_id"] == prepared.job.id:
            failed.set()

    hass.bus.async_listen(f"{DOMAIN}_job_failed", on_failed)
    assert await hass.config_entries.async_reload(entry.entry_id)
    async with asyncio.timeout(5):
        await failed.wait()
    assert hass.states.is_state("switch.heater", "off")
    saved, invalid = await DeferredActionsStorage(hass).async_load()
    assert not invalid and saved[prepared.job.id].status == "failed"
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    assert switches == ["turn_off"]


async def test_partial_recovery_after_restart_requires_review(hass, entry, switches):
    manager = entry.runtime_data.manager
    hass.states.async_set("switch.pump", "unknown")
    journal = {}

    async def turn_on(call):
        saved, invalid = await DeferredActionsStorage(hass).async_load()
        assert not invalid
        journal.update(saved)
        for entity in call.data["entity_id"]:
            hass.states.async_set(entity, "on")

    hass.services.async_register("switch", "turn_on", turn_on)
    result = await run(
        hass,
        {
            "start_action": "switch.turn_on",
            "target": {"entity_id": ["switch.heater", "switch.pump"]},
            "duration": "00:20:00",
        },
    )
    job_id = result["job"]["id"]
    assert "incomplete" not in result["job"]["linkage"]
    await manager._storage.async_save(journal)
    done = asyncio.Event()

    @callback
    def failed(event):
        if event.data["job_id"] == job_id:
            done.set()

    hass.bus.async_listen(f"{DOMAIN}_job_failed", failed)
    assert await hass.config_entries.async_reload(entry.entry_id)
    async with asyncio.timeout(5):
        await done.wait()
    assert hass.states.is_state("switch.pump", "on")
    assert hass.states.is_state("switch.heater", "off")
    assert switches == ["turn_off"]
    stored, invalid = await DeferredActionsStorage(hass).async_load()
    assert not invalid and stored[job_id].status == "failed"
    assert "complete recovery" in stored[job_id].last_error


async def test_do_not_compensate_unreached_actions_after_custom_step(hass, entry, switches):
    async def fail(call):
        # A separate user has turned the pump on during the custom step.
        hass.states.async_set("switch.pump", "on")
        raise HomeAssistantError("stopped before second action")

    hass.states.async_set("switch.pump", "off")
    hass.services.async_register("probe", "fail", fail)
    data = pair()
    data["start_sequence"].append(
        {"action": "switch.turn_on", "target": {"entity_id": "switch.pump"}}
    )
    data["end_sequence"][0]["target"]["entity_id"] = ["switch.heater", "switch.pump"]
    with pytest.raises(HomeAssistantError, match="stopped before second"):
        await run(hass, data)
    assert hass.states.is_state("switch.pump", "on")
    assert hass.states.is_state("switch.heater", "off")
    (review,) = entry.runtime_data.manager.jobs.values()
    assert review.status == "failed"


async def test_shorthand_must_address_the_same_entities_in_a_mixed_area(hass, entry, switches):
    area = ar.async_get(hass).async_create("Workshop")
    entities = er.async_get(hass)
    for domain in ("switch", "light"):
        entity = entities.async_get_or_create(domain, "probe", "tool", suggested_object_id="tool")
        entities.async_update_entity(entity.entity_id, area_id=area.id)
        hass.states.async_set(entity.entity_id, "off")

    @callback
    def turn_off(call):
        raise AssertionError("Mismatched end step should never be scheduled")

    hass.services.async_register("light", "turn_off", turn_off)
    with pytest.raises(ServiceValidationError):
        await run(
            hass,
            {
                "duration": "00:20:00",
                "start_action": "switch.turn_on",
                "end_action": "light.turn_off",
            },
            {"area_id": area.id},
        )
    assert not switches and not entry.runtime_data.manager.jobs


async def test_unavailable_shorthand_end_rejected_before_turn_on(hass, entry, switches):
    with pytest.raises(ServiceValidationError):
        await run(
            hass,
            {
                "duration": "00:10:00",
                "start_action": "switch.turn_on",
                "end_action": "switch.turn_of",
            },
            {"entity_id": "switch.heater"},
        )
    assert not switches and not entry.runtime_data.manager.jobs


@pytest.mark.parametrize("data_field", ["data", "data_template"])
async def test_paired_actions_reject_hidden_selectors(hass, entry, switches, data_field):
    data = pair()
    data["start_sequence"].pop()
    data["start_sequence"][0][data_field] = {"area_id": "extra_room"}
    with pytest.raises(ServiceValidationError):
        await run(hass, data)
    assert not switches and not entry.runtime_data.manager.jobs


@pytest.mark.parametrize("change", ["different_state", "lost_end_service"])
async def test_recheck_before_dispatch_after_journal(hass, entry, switches, monkeypatch, change):
    """Do not start or compensate using permissions from a stale state sample."""
    manager = entry.runtime_data.manager
    save = manager._storage.async_save

    async def change_while_saving(jobs):
        await save(jobs)
        if manager._start_intents:
            if change == "different_state":
                hass.states.async_set("switch.heater", "on")
            else:
                hass.services.async_remove("switch", "turn_off")

    monkeypatch.setattr(manager._storage, "async_save", change_while_saving)
    data = pair()
    data["start_sequence"].pop()
    with pytest.raises(ServiceValidationError):
        await run(hass, data)
    assert not switches and not manager.jobs
    assert not manager._create_reservations and not manager._start_intents
    assert await DeferredActionsStorage(hass).async_load() == ({}, [])
    assert hass.states.is_state("switch.heater", "on" if change == "different_state" else "off")


@pytest.mark.parametrize("end", ["unregistered", "disabled", "mixed_selectors"])
async def test_reject_unusable_or_ambiguous_explicit_end_before_start(hass, entry, switches, end):
    data = pair()
    data["start_sequence"].pop()
    if end == "unregistered":
        data["end_sequence"][0]["action"] = "switch.turn_of"
    elif end == "disabled":
        data["end_sequence"] = [
            {
                "action": "switch.turn_off",
                "target": {"entity_id": "switch.heater"},
                "enabled": False,
            }
        ] * 2
    else:
        data["target"] = {"entity_id": "switch.other"}
    with pytest.raises(ServiceValidationError):
        await run(hass, data)
    assert not switches and not entry.runtime_data.manager.jobs


async def test_custom_action_keeps_literal_group_target(hass, entry, recorded):
    hass.states.async_set("switch.heater", "off")
    hass.states.async_set("group.room", "off", {"entity_id": ["switch.heater"]})
    result = await run(
        hass,
        {"duration": 120, "start_action": "probe.record", "end_action": "probe.record"},
        {"entity_id": "group.room"},
    )
    assert recorded[0].data["entity_id"] == ["group.room"]
    assert result["job"]["sequence"][0]["target"] == {"entity_id": ["group.room"]}


async def test_device_only_service_retains_its_direct_device_id(hass, entry, recorded):
    device = dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id, identifiers={("probe", "bridge")}, name="Bridge"
    )
    template = {
        "duration": "00:10:00",
        "start_action": "probe.record",
        "end_action": "probe.record",
    }
    with pytest.raises(ServiceValidationError):
        await run(hass, template, {"device_id": [device.id, "missing"]})
    assert not recorded
    job = (await run(hass, template, {"device_id": device.id}))["job"]
    assert job["sequence"][0]["target"] == {"device_id": [device.id]}
    assert len(recorded) == 1
    assert (await entry.runtime_data.manager.async_execute_now(job["id"]))["status"] == "completed"
    assert len(recorded) == 2 and all(device.id in call.data["device_id"] for call in recorded)


async def test_missing_device_cannot_disappear_from_frozen_selector(hass, entry, switches):
    with pytest.raises(ServiceValidationError):
        await run(
            hass,
            {"duration": "00:10:00", "start_action": "switch.turn_on"},
            {"entity_id": "switch.heater", "device_id": "missing"},
        )
    assert not switches and not entry.runtime_data.manager.jobs


@pytest.mark.parametrize("half, enabled", [("start", False), ("start", "false"), ("end", "false")])
async def test_all_disabled_half_never_arms_or_starts(hass, entry, switches, half, enabled):
    data = pair()
    data["start_sequence"].pop()
    action = data[half + "_sequence"][0]
    data[half + "_sequence"] = [{**action, "enabled": enabled} for _ in range(2)]
    with pytest.raises(ServiceValidationError):
        await run(hass, data)
    assert not switches and not entry.runtime_data.manager.jobs
    assert not entry.runtime_data.manager._start_intents


async def test_quoted_enabled_steps_still_pair_and_run(hass, entry, switches):
    data = pair()
    data["start_sequence"].pop()
    for half in ("start_sequence", "end_sequence"):
        data[half][0]["enabled"] = "true"
    job = (await run(hass, data))["job"]
    assert switches == ["turn_on"]
    assert (await entry.runtime_data.manager.async_execute_now(job["id"]))["status"] == "completed"
    assert switches == ["turn_on", "turn_off"]


@pytest.mark.parametrize("half", ["start", "end"])
async def test_disabled_separator_does_not_break_safe_recovery(hass, entry, switches, half):
    async def fail(call):
        raise HomeAssistantError("after the enabled start")

    hass.services.async_register("probe", "fail", fail)
    data = pair()
    data[f"{half}_sequence"].insert(0, {"delay": "00:00:20", "enabled": "off"})
    with pytest.raises(HomeAssistantError, match="after the enabled start"):
        await run(hass, data)
    assert switches == ["turn_on", "turn_off"]
    assert hass.states.is_state("switch.heater", "off")
    assert not entry.runtime_data.manager.jobs


async def test_disabled_placeholder_cannot_hide_a_templated_only_end(hass, entry, switches):
    data = pair()
    data["start_sequence"].pop()
    data["end_sequence"][0]["enabled"] = "{{ false }}"
    data["end_sequence"].insert(0, {"delay": "00:00:20", "enabled": False})
    with pytest.raises(ServiceValidationError, match="must be enabled"):
        await run(hass, data)
    assert not switches and not entry.runtime_data.manager.jobs


async def test_stale_disabled_target_does_not_prevent_enabled_pair(hass, entry, switches):
    data = pair()
    data["start_sequence"].pop()
    data["end_sequence"].insert(
        0, {"action": "switch.turn_off", "enabled": False, "target": {"device_id": "removed"}}
    )
    result = await run(hass, data)
    await entry.runtime_data.manager.async_execute_now(result["job"]["id"])
    assert switches == ["turn_on", "turn_off"]


@pytest.mark.parametrize("data_field", ["data", "data_template"])
@pytest.mark.parametrize("half", ["start", "end"])
async def test_dynamic_data_key_must_not_add_an_unpaired_selector(
    hass, entry, switches, data_field, half
):
    data = pair()
    data["start_sequence"].pop()
    data[f"{half}_sequence"][0][data_field] = {"{{ 'area_id' }}": "extra_room"}
    with pytest.raises(ServiceValidationError):
        await run(hass, data)
    assert not switches and not entry.runtime_data.manager.jobs


async def test_paired_action_with_templated_data_value(hass, entry, switches):
    data = pair()
    data["start_sequence"].pop()
    data["start_sequence"][0]["data"] = {"example": "{{ 5 + 2 }}"}
    result = await run(hass, data)
    await entry.runtime_data.manager.async_execute_now(result["job"]["id"])
    assert switches == ["turn_on", "turn_off"]


async def test_registered_end_schema_is_rechecked_after_journaling(
    hass, entry, switches, monkeypatch
):
    manager = entry.runtime_data.manager
    save = manager._storage.async_save

    def reject(payload):
        raise ValueError("device now requires a mode")

    async def replaced(call):
        pytest.fail("invalid end should never be called")

    async def change_while_saving(jobs):
        await save(jobs)
        if manager._start_intents:
            hass.services.async_register("switch", "turn_off", replaced, schema=reject)

    monkeypatch.setattr(manager._storage, "async_save", change_while_saving)
    data = pair()
    data["start_sequence"].pop()
    with pytest.raises(ServiceValidationError, match="requires a mode"):
        await run(hass, data)
    assert not switches and not manager.jobs
    assert not manager._create_reservations and not manager._start_intents
    assert await DeferredActionsStorage(hass).async_load() == ({}, [])


async def test_end_schema_checks_templated_values_at_execution(hass, entry, switches):
    calls = []

    def requires_number(payload):
        if not isinstance(payload.get("number"), int):
            raise ValueError("number required")
        return payload

    async def end(call):
        calls.append(call.data["number"])
        hass.states.async_set("switch.heater", "off")

    hass.services.async_register("switch", "turn_off", end, schema=requires_number)
    data = pair()
    data["start_sequence"].pop()
    data["end_sequence"][0]["data"] = {"number": "{{ 5 + 2 }}"}
    result = await run(hass, data)
    assert not calls and switches == ["turn_on"]
    await entry.runtime_data.manager.async_execute_now(result["job"]["id"])
    assert calls == [7]
    assert hass.states.is_state("switch.heater", "off")


async def test_replacing_pending_recovery_sequence_uses_normal_execution(hass, entry, recorded):
    manager = entry.runtime_data.manager
    job = await manager.async_create(
        name="Pending recovery",
        delay={"minutes": 10},
        sequence=[{"action": "switch.turn_off", "target": {"entity_id": ["switch.heater"]}}],
        linkage={"operation": "run_for", "phase": "recovering", "incomplete": True},
    )
    updated = await manager.async_update(job["id"], sequence=[{"action": "probe.record"}])
    assert updated["linkage"].get("phase") != "recovering"
    assert "incomplete" not in updated["linkage"]
    assert await hass.config_entries.async_reload(entry.entry_id)
    result = await entry.runtime_data.manager.async_execute_now(job["id"])
    assert result["status"] == "completed" and len(recorded) == 1


@pytest.mark.parametrize("restart", [False, True])
async def test_one_failed_turn_off_does_not_skip_other_recovery_domains(
    hass, entry, switches, restart
):
    hass.states.async_set("fan.air", "off")
    snapshot = {}

    async def fan(call):
        hass.states.async_set("fan.air", "on" if call.service == "turn_on" else "off")

    async def broken(call):
        raise HomeAssistantError("switch cannot turn off")

    async def after_both(call):
        if not restart:
            raise HomeAssistantError("after both effects")
        jobs, rejected = await DeferredActionsStorage(hass).async_load()
        assert not rejected
        snapshot.update(jobs)

    hass.services.async_register("fan", "turn_on", fan)
    hass.services.async_register("fan", "turn_off", fan)
    hass.services.async_register("switch", "turn_off", broken)
    hass.services.async_register("probe", "fail", after_both)
    data = pair()
    data["start_sequence"].insert(1, {"action": "fan.turn_on", "target": {"entity_id": "fan.air"}})
    data["end_sequence"].append({"action": "fan.turn_off", "target": {"entity_id": "fan.air"}})

    if restart:
        await run(hass, data)
        assert hass.states.is_state("fan.air", "on")
        await entry.runtime_data.manager._storage.async_save(snapshot)
        done = asyncio.Event()

        @callback
        def failed(event):
            done.set()

        hass.bus.async_listen(f"{DOMAIN}_job_failed", failed)
        assert await hass.config_entries.async_reload(entry.entry_id)
        async with asyncio.timeout(5):
            await done.wait()
    else:
        with pytest.raises(HomeAssistantError, match="after both effects"):
            await run(hass, data)

    assert hass.states.is_state("fan.air", "off")
    assert hass.states.is_state("switch.heater", "on")
    jobs, rejected = await DeferredActionsStorage(hass).async_load()
    assert not rejected
    (failed_job,) = jobs.values()
    assert failed_job.status == "failed" and failed_job.last_error


def two_switches():
    data = pair()
    data["start_sequence"][1] = {"action": "switch.turn_on", "target": {"entity_id": "switch.pump"}}
    data["end_sequence"][0]["target"]["entity_id"] = ["switch.heater", "switch.pump"]
    return data


@pytest.mark.parametrize(
    ("cancel_writes", "cancel_queued"),
    [(0, None), (1, None), (2, None), (0, "caller"), (0, "preflight")],
)
async def test_flag_only_repair_does_not_block_turn_off_on_busy_queue(
    hass, entry, switches, monkeypatch, cancel_writes, cancel_queued
):
    manager = entry.runtime_data.manager
    hass.states.async_set("switch.pump", "on")
    checking = asyncio.Event()
    turned_off = asyncio.Event()
    reject = asyncio.Event()
    authorize = services.async_authorize
    store = manager._storage._store
    save = store.async_save
    interrupted = 0

    async def cancel_correction(data):
        nonlocal interrupted
        if turned_off.is_set() and data["jobs"] and interrupted < cancel_writes:
            interrupted += 1
            raise asyncio.CancelledError
        await save(data)

    monkeypatch.setattr(store, "async_save", cancel_correction)
    queued = asyncio.Event()
    correction = manager.async_restrict_start_recovery

    async def track_correction(*args, **kwargs):
        nonlocal update
        update = asyncio.current_task()
        queued.set()
        await correction(*args, **kwargs)

    update = None
    monkeypatch.setattr(manager, "async_restrict_start_recovery", track_correction)

    async def hold_second_check(*args, **kwargs):
        if hass.states.is_state("switch.heater", "on"):
            checking.set()
            await reject.wait()
            raise HomeAssistantError("second check failed")
        return await authorize(*args, **kwargs)

    async def turn_off(call):
        assert call.data["entity_id"] == ["switch.heater"]
        hass.states.async_set("switch.heater", "off")
        turned_off.set()

    monkeypatch.setattr(services, "async_authorize", hold_second_check)
    hass.services.async_register("switch", "turn_off", turn_off)
    pending = asyncio.create_task(run(hass, two_switches()))
    try:
        async with asyncio.timeout(5):
            await checking.wait()
            async with manager._lock:
                if cancel_queued == "preflight":
                    reject.set()
                else:
                    pending.cancel()
                await turned_off.wait()
                if cancel_queued:
                    await queued.wait()
                    assert update is not None and update.cancel()
            if cancel_queued == "preflight":
                with pytest.raises(HomeAssistantError, match="second check failed"):
                    await pending
    finally:
        if cancel_queued != "preflight" or not pending.done():
            pending.cancel()
            with pytest.raises(asyncio.CancelledError):
                await pending
    assert switches == ["turn_on"]
    assert hass.states.is_state("switch.pump", "on")
    assert interrupted == cancel_writes
    assert not manager._start_intents
    if cancel_writes == 2:
        assert manager._retry_delay
        await manager._async_retry_storage(utc_now())
    assert not manager._retry_delay
    assert await DeferredActionsStorage(hass).async_load() == ({}, [])


@pytest.mark.parametrize("fail_at", [2, 3], ids=["second", "arm"])
async def test_cancel_during_start_repair_settles_disk_before_return(
    hass, entry, switches, monkeypatch, fail_at
):
    """Cancellation during repair must not leave the compensated start on disk."""
    manager = entry.runtime_data.manager
    hass.states.async_set("switch.pump", "off")
    store = manager._storage._store
    save = store.async_save
    repairing = asyncio.Event()
    release = asyncio.Event()
    writes = 0

    async def hold_repair(data):
        nonlocal writes
        writes += 1
        if writes == fail_at + 1:
            repairing.set()
            await release.wait()
        await save(data)
        if writes == fail_at:
            raise OSError("failure after write")

    monkeypatch.setattr(store, "async_save", hold_repair)
    data = dict(two_switches(), job_key="pair", conflict_mode="reject_same_key")
    pending = asyncio.create_task(run(hass, data))
    async with asyncio.timeout(5):
        try:
            await repairing.wait()
            pending.cancel()
            await asyncio.sleep(0)
            pending.cancel()
            await asyncio.sleep(0)
        finally:
            release.set()
        with pytest.raises(asyncio.CancelledError):
            await pending
    assert switches == ["turn_on"] * (fail_at - 1) + ["turn_off"]
    assert not manager._create_reservations and not manager._start_intents
    assert await DeferredActionsStorage(hass).async_load() == ({}, [])
    assert not manager._retry_delay and not manager._storage_issue


@pytest.mark.parametrize("fail_at", [1, 2, 3], ids=["first", "second", "arm"])
async def test_failed_readback_repairs_written_start_before_recovery(
    hass, entry, switches, monkeypatch, fail_at
):
    """A restart before retry must not see an undispatched target or an armed timer."""
    hass.states.async_set("switch.pump", "off")
    verify = storage._verify_queue
    writes = 0
    snapshots = []

    def fail_once(path, snapshot):
        nonlocal writes
        writes += 1
        if writes == fail_at:
            raise OSError("transient readback failure")
        return verify(path, snapshot)

    async def turn_off(call):
        saved, rejected = await DeferredActionsStorage(hass).async_load()
        snapshots.append((saved, rejected))
        for entity in call.data["entity_id"]:
            hass.states.async_set(entity, "off")

    monkeypatch.setattr(storage, "_verify_queue", fail_once)
    hass.services.async_register("switch", "turn_off", turn_off)
    with pytest.raises(HomeAssistantError):
        await run(hass, two_switches())
    assert switches == ["turn_on"] * (fail_at - 1)
    if fail_at > 1:
        ((saved, rejected),) = snapshots
        assert not rejected
        (marker,) = saved.values()
        assert marker.status == "executing"
        targets = marker.linkage["recovery"][0]["target"]["entity_id"]
        assert targets == ["switch.heater", "switch.pump"][: fail_at - 1]
    else:
        assert not snapshots
    assert await DeferredActionsStorage(hass).async_load() == ({}, [])


async def test_first_direct_failure_never_compensates_a_later_unreached_turn_on(
    hass, entry, switches
):
    """The journal and immediate compensation must agree on which steps could have run."""
    hass.states.async_set("switch.pump", "off")
    recovery = []

    async def turn_on(call):
        saved, rejected = await DeferredActionsStorage(hass).async_load()
        assert not rejected
        recovery.extend(next(iter(saved.values())).linkage["recovery"])
        hass.states.async_set("switch.heater", "on")
        # A separate action turns the pump on while the first call is running.
        hass.states.async_set("switch.pump", "on")
        raise HomeAssistantError("stopped in first direct action")

    hass.services.async_register("switch", "turn_on", turn_on)
    data = two_switches()
    with pytest.raises(HomeAssistantError, match="stopped in first direct action"):
        await run(hass, data)
    assert hass.states.is_state("switch.pump", "on")
    assert hass.states.is_state("switch.heater", "off")
    assert recovery == [{"action": "switch.turn_off", "target": {"entity_id": ["switch.heater"]}}]


async def test_progressive_journal_preserves_service_responses_and_context(hass, entry, switches):
    hass.states.async_set("switch.pump", "off")
    calls = []

    async def turn_on(call):
        calls.append(call)
        hass.states.async_set(call.data["entity_id"][0], "on")
        if call.return_response:
            return {"value": 21}
        return None

    hass.services.async_register(
        "switch", "turn_on", turn_on, supports_response=SupportsResponse.OPTIONAL
    )
    data = two_switches()
    data["start_sequence"][0]["response_variable"] = "previous"
    data["start_sequence"][1]["data"] = {"number": "{{ previous.value * 2 }}"}
    result = await run(hass, data)
    assert len(calls) == 2 and calls[1].data["number"] == 42
    assert calls[0].context.id == calls[1].context.id
    await entry.runtime_data.manager.async_execute_now(result["job"]["id"])
    assert hass.states.is_state("switch.pump", "off") and hass.states.is_state(
        "switch.heater", "off"
    )


@pytest.mark.parametrize(
    "change",
    ["write_error", "new_state", "cancel_after_save", "repair_error", "already_on", "cancel_write"],
)
async def test_second_journal_failure_compensates_only_the_first_call(
    hass, entry, switches, monkeypatch, change
):
    hass.states.async_set("switch.pump", "off")
    manager = entry.runtime_data.manager
    save = manager._storage._store.async_save

    if change == "already_on":
        hass.states.async_set("switch.pump", "on")
    checking = asyncio.Event()
    authorize = services.async_authorize
    interrupted = False

    async def after_save(*args, **kwargs):
        if change == "cancel_after_save" and hass.states.is_state("switch.pump", "on"):
            checking.set()
            await asyncio.Event().wait()
        return await authorize(*args, **kwargs)

    async def during_second_save(data):
        nonlocal interrupted
        if data["jobs"] and manager._start_intents:
            recovery = data["jobs"][0]["linkage"]["recovery"]
            if len(recovery[0]["target"]["entity_id"]) == 2:
                if change == "write_error":
                    raise OSError("second write failed")
                hass.states.async_set("switch.pump", "on")
            elif change == "already_on" and data["jobs"][0]["linkage"]["incomplete"]:
                # The target list stays the same, but this undispatched step
                # would leave a false partial-recovery warning after restart.
                hass.states.async_set("switch.pump", "off")
            elif change == "repair_error" and hass.states.is_state("switch.pump", "on"):
                raise OSError("rollback journal is read-only")
            elif change == "cancel_write" and hass.states.is_state("switch.pump", "on"):
                if not interrupted:
                    interrupted = True
                    raise asyncio.CancelledError
        await save(data)

    disk_targets = []

    async def inspect_rollback(call):
        saved, rejected = await DeferredActionsStorage(hass).async_load()
        assert not rejected
        linkage = next(iter(saved.values())).linkage
        assert not linkage["incomplete"]
        marker = linkage["recovery"]
        disk_targets.extend(marker[0]["target"]["entity_id"])
        switches.append(call.service)
        for entity in call.data["entity_id"]:
            hass.states.async_set(entity, "off")

    hass.services.async_register("switch", "turn_off", inspect_rollback)
    monkeypatch.setattr(manager._storage._store, "async_save", during_second_save)
    if change == "cancel_after_save":
        monkeypatch.setattr(services, "async_authorize", after_save)
        pending = asyncio.create_task(run(hass, two_switches()))
        async with asyncio.timeout(5):
            try:
                await checking.wait()
            finally:
                pending.cancel()
            with pytest.raises(asyncio.CancelledError):
                await pending
    else:
        with pytest.raises(HomeAssistantError):
            await run(hass, two_switches())
    assert interrupted == (change == "cancel_write")
    if change != "repair_error":
        assert disk_targets == ["switch.heater"]
    else:
        assert manager._storage_issue and manager._retry_delay
    assert switches == ["turn_on", "turn_off"]
    assert hass.states.is_state("switch.heater", "off")
    expected = "off" if change in {"write_error", "already_on"} else "on"
    assert hass.states.is_state("switch.pump", expected)
    assert not manager._create_reservations and not manager._start_intents
    if change in {"write_error", "repair_error"}:
        await manager._async_retry_storage(utc_now())
    assert await DeferredActionsStorage(hass).async_load() == ({}, [])


@pytest.mark.parametrize("kind", ["unregistered", "hidden_selector", "missing_start"])
async def test_literal_service_template_uses_paired_preflight(hass, entry, switches, kind):
    data = pair()
    data["start_sequence"].pop()
    start = data["start_sequence"][0]
    end = data["end_sequence"][0]
    start["service_template"] = start.pop("action")
    end["service_template"] = end.pop("action")
    if kind == "unregistered":
        end["service_template"] = "switch.turn_of"
    elif kind == "hidden_selector":
        start["data"] = {"area_id": "extra"}
    else:
        start["target"] = {"entity_id": "switch.missing"}
    with pytest.raises(ServiceValidationError):
        await run(hass, data)
    assert not switches and not entry.runtime_data.manager.jobs


async def test_literal_service_template_is_recovered_if_a_later_step_fails(hass, entry, switches):
    async def fail(call):
        raise HomeAssistantError("after legacy start")

    hass.services.async_register("probe", "fail", fail)
    data = pair()
    for half in ("start_sequence", "end_sequence"):
        step = data[half][0]
        step["service_template"] = step.pop("action").upper()
    with pytest.raises(HomeAssistantError, match="after legacy start"):
        await run(hass, data)
    assert switches == ["turn_on", "turn_off"]
    assert hass.states.is_state("switch.heater", "off")
    assert not entry.runtime_data.manager.jobs


async def test_literal_service_template_missing_target_has_an_outcome(hass, entry, switches):
    manager = entry.runtime_data.manager
    job = await manager.async_create(
        name="Legacy target",
        delay={"minutes": 2},
        sequence=[
            {"service_template": "switch.turn_on", "target": {"entity_id": "switch.missing"}}
        ],
    )
    result = await manager.async_execute_now(job["id"])
    assert result["status"] == "failed"
    assert "switch.missing" in result["last_error"]
    assert not switches


@pytest.mark.parametrize("count", [1, 2])
async def test_templated_disabled_start_never_arms_a_turn_off(hass, entry, switches, count):
    hass.states.async_set("switch.heater", "on")
    data = pair()
    data["start_sequence"] = [{**data["start_sequence"][0], "enabled": "{{ false }}"}] * count
    with pytest.raises(ServiceValidationError, match="enabled"):
        await run(hass, data)
    assert not switches and hass.states.is_state("switch.heater", "on")
    assert not entry.runtime_data.manager.jobs


async def test_enabled_template_uses_one_decision_for_start_and_recovery(hass, entry, switches):
    async def fail(call):
        raise HomeAssistantError("after templated start")

    hass.services.async_register("probe", "fail", fail)
    data = pair()
    data["start_sequence"][0]["enabled"] = "{{ 1 == 1 }}"
    with pytest.raises(HomeAssistantError, match="after templated start"):
        await run(hass, data)
    assert switches == ["turn_on", "turn_off"]
    assert hass.states.is_state("switch.heater", "off")
    assert not entry.runtime_data.manager.jobs


@pytest.mark.parametrize("sibling", ["conditional", "delay", "other"])
async def test_extra_step_cannot_hide_a_templated_paired_end(hass, entry, switches, sibling):
    data = pair()
    data["start_sequence"].pop()
    data["end_sequence"][0]["enabled"] = "{{ false }}"
    if sibling == "conditional":
        step = dict(data["end_sequence"][0])
    elif sibling == "delay":
        step = {"delay": "00:00:00"}
    else:
        step = {"action": "switch.turn_off", "target": {"entity_id": "switch.other"}}
    data["end_sequence"].append(step)
    with pytest.raises(ServiceValidationError, match="enabled"):
        await run(hass, data)
    assert not switches and not entry.runtime_data.manager.jobs


async def test_invalid_start_enable_template_cannot_have_earlier_effects(hass, entry, switches):
    data = two_switches()
    hass.states.async_set("switch.pump", "off")
    data["start_sequence"][1]["enabled"] = "{{ states('switch.heater') }}"
    with pytest.raises(ServiceValidationError, match="enabled"):
        await run(hass, data)
    assert not switches and not entry.runtime_data.manager.jobs


@pytest.mark.parametrize("half", ["start_sequence", "end_sequence"])
async def test_delay_cannot_hide_an_explicitly_disabled_pair(hass, entry, switches, half):
    data = pair()
    data["start_sequence"].pop()
    data[half][0]["enabled"] = False
    data[half].append({"delay": "00:00:00"})
    with pytest.raises(ServiceValidationError, match="enabled"):
        await run(hass, data)
    assert not switches and not entry.runtime_data.manager.jobs


@pytest.mark.parametrize("half", ["start_sequence", "end_sequence"])
@pytest.mark.parametrize(
    "kind",
    [
        "entity_id",
        "area_id",
        "legacy",
        "stale_area",
        "partial_registry",
        "template_sibling",
        "data_template",
    ],
)
async def test_another_device_cannot_cover_a_disabled_pair(hass, entry, switches, half, kind):
    area = ar.async_get(hass).async_create("Boiler")
    heater = er.async_get(hass).async_get_or_create(
        "switch", "probe", "heater", suggested_object_id="heater"
    )
    er.async_get(hass).async_update_entity(heater.entity_id, area_id=area.id)
    hass.states.async_set(heater.entity_id, "off")
    hass.states.async_set("switch.pump", "off")
    data = two_switches()
    data["start_sequence"][0]["target"] = {"entity_id": heater.entity_id}
    data["end_sequence"] = [
        {"action": "switch.turn_off", "target": {"entity_id": name}}
        for name in (heater.entity_id, "switch.pump")
    ]
    step = data[half][0]
    step["enabled"] = "off"
    if kind == "legacy":
        step["data"] = step.pop("target")
        step["service_template"] = step.pop("action").upper()
    if kind == "area_id":
        step["target"] = {"area_id": area.id}
    if kind == "stale_area":
        step["target"]["area_id"] = "deleted_area"
    if kind == "partial_registry":
        step["target"]["entity_id"] = [heater.id, "f" * 32]
    if kind == "template_sibling":
        step["target"]["device_id"] = "{{ 'old_device' }}"
    if kind == "data_template":
        step["data_template"] = step.pop("target")
    with pytest.raises(ServiceValidationError, match="enabled"):
        await run(hass, data)
    assert not switches and not entry.runtime_data.manager.jobs


async def test_disabled_copy_of_a_live_step_does_not_invalidate_the_pair(hass, entry, switches):
    data = pair()
    data["start_sequence"].pop()
    for half in ("start_sequence", "end_sequence"):
        data[half].append({**data[half][0], "enabled": False})
    job = (await run(hass, data))["job"]
    assert switches == ["turn_on"]
    assert (await entry.runtime_data.manager.async_execute_now(job["id"]))["status"] == "completed"
    assert switches == ["turn_on", "turn_off"]

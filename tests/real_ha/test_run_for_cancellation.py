"""Interrupt run_for at cleanup boundaries after a failed start."""

import asyncio

import pytest
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError

from custom_components.deferred_actions.const import DOMAIN
from custom_components.deferred_actions.models import utc_now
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


async def test_reload_allows_both_compensation_and_confirmation(hass, entry, monkeypatch):
    """Reload must allow dispatch, a late report and the final durable write."""
    manager = entry.runtime_data.manager
    hass.states.async_set("switch.heater", "off")
    started = asyncio.Event()
    effects = []

    async def turn_on(call):
        hass.states.async_set("switch.heater", "on")
        started.set()
        await asyncio.Event().wait()

    async def turn_off(call):
        effects.append("off")
        hass.loop.call_later(0.05, hass.states.async_set, "switch.heater", "off")

    hass.services.async_register("switch", "turn_on", turn_on)
    hass.services.async_register("switch", "turn_off", turn_off)
    pending = asyncio.create_task(run(hass))
    async with asyncio.timeout(5):
        await started.wait()
        wait = asyncio.wait

        deadlines = []

        async def observe(tasks, **kwargs):
            if tasks == manager._execution_tasks:
                deadlines.append(kwargs["timeout"])
            return await wait(tasks, **kwargs)

        monkeypatch.setattr(asyncio, "wait", observe)
        unloaded = await manager.async_unload()
        with pytest.raises(asyncio.CancelledError):
            await pending
    assert unloaded
    assert deadlines and deadlines[0] > 10 + 5
    assert effects == ["off"]
    assert not manager._start_intents
    assert await DeferredActionsStorage(hass).async_load() == ({}, [])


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


@pytest.mark.parametrize(
    ("index", "variant"),
    [(1, "new"), (2, "new"), (3, "new"), (3, "replace"), (2, "outage")],
    ids=["first", "second", "arm", "replace", "outage"],
)
async def test_cancel_during_journal_write_removes_undispatched_intent(
    hass, entry, monkeypatch, index, variant
):
    """Stop while HA is actually writing, before the next dispatch or arm."""
    manager = entry.runtime_data.manager
    if variant == "replace":
        await manager.async_create(
            name="Earlier timer",
            job_key="both",
            delay={"minutes": 10},
            sequence=[{"event": "old_timer"}],
        )
    before = await DeferredActionsStorage(hass).async_load()
    switches = ["switch.heater", "switch.pump"]
    for entity in switches:
        hass.states.async_set(entity, "off")
    effects = []
    writing = asyncio.Event()
    release = asyncio.Event()
    original = manager._storage._store.async_save

    async def delayed_write(snapshot):
        if variant == "outage" and release.is_set():
            raise OSError("read-only during cancelled write repair")
        if snapshot["jobs"]:
            job = snapshot["jobs"][0]
            number = (
                3
                if job["status"] == "pending"
                else len(job["linkage"]["recovery"][0]["target"]["entity_id"])
            )
            if number == index:
                writing.set()
                await release.wait()
        await original(snapshot)

    async def change(call):
        effects.append((call.service, call.data["entity_id"]))
        for entity in call.data["entity_id"]:
            hass.states.async_set(entity, "on" if call.service == "turn_on" else "off")

    monkeypatch.setattr(manager._storage._store, "async_save", delayed_write)
    hass.services.async_register("switch", "turn_on", change)
    hass.services.async_register("switch", "turn_off", change)
    pending = asyncio.create_task(
        hass.services.async_call(
            DOMAIN,
            "run_for",
            {
                "duration": "00:05:00",
                "start_sequence": [
                    {"action": "switch.turn_on", "target": {"entity_id": entity}}
                    for entity in switches
                ],
                "end_sequence": {"action": "switch.turn_off", "target": {"entity_id": switches}},
                "job_key": "both",
                "conflict_mode": "replace_same_key" if variant == "replace" else "reject_same_key",
            },
            blocking=True,
            return_response=True,
        )
    )
    async with asyncio.timeout(5):
        try:
            await writing.wait()
            pending.cancel()
            await asyncio.sleep(0)
            pending.cancel()
            if index <= len(switches):
                # Somebody else switched on this device during the save.
                hass.states.async_set(switches[index - 1], "on")
        finally:
            release.set()
        with pytest.raises(asyncio.CancelledError):
            await pending
    dispatched = switches[: index - 1]
    expected = [("turn_on", [entity]) for entity in dispatched]
    if dispatched:
        expected.append(("turn_off", dispatched))
    assert effects == expected
    if index <= len(switches):
        assert hass.states.is_state(switches[index - 1], "on")
    assert all(hass.states.is_state(entity, "off") for entity in dispatched)
    assert not manager._create_reservations and not manager._start_intents
    if variant == "outage":
        assert manager._retry_delay and manager._storage_issue
        monkeypatch.setattr(manager._storage._store, "async_save", original)
        await manager._async_retry_storage(utc_now())
    # A restart right now must not turn off the device we never reached.
    assert await DeferredActionsStorage(hass).async_load() == before
    assert not manager._retry_delay


async def test_cancelled_arm_holds_key_until_recovery_finishes(hass, entry, monkeypatch):
    manager = entry.runtime_data.manager
    hass.states.async_set("switch.heater", "off")
    writing = asyncio.Event()
    release = asyncio.Event()
    original = manager._storage._store.async_save
    conflicts = []

    async def hold_arm(snapshot):
        if any(job["status"] == "pending" for job in snapshot["jobs"]):
            writing.set()
            await release.wait()
        await original(snapshot)

    async def change(call):
        if call.service == "turn_off":
            try:
                await hass.services.async_call(
                    DOMAIN,
                    "create",
                    {
                        "name": "Race",
                        "job_key": "heat",
                        "conflict_mode": "keep_all",
                        "delay": "00:05:00",
                        "sequence": {"event": "unexpected"},
                    },
                    blocking=True,
                )
            except ServiceValidationError:
                conflicts.append(True)
        hass.states.async_set("switch.heater", "on" if call.service == "turn_on" else "off")

    monkeypatch.setattr(manager._storage._store, "async_save", hold_arm)
    for service in ("turn_on", "turn_off"):
        hass.services.async_register("switch", service, change)
    pending = asyncio.create_task(run(hass))
    async with asyncio.timeout(5):
        try:
            await writing.wait()
            pending.cancel()
            await asyncio.sleep(0)
        finally:
            release.set()
        with pytest.raises(asyncio.CancelledError):
            await pending
    assert conflicts == [True]
    assert not manager._create_reservations and not manager.jobs
    assert hass.states.is_state("switch.heater", "off")
    assert (await run(hass))["job"]["status"] == "pending"


async def test_matching_journal_does_not_delay_turn_off_behind_queue_lock(hass, entry):
    manager = entry.runtime_data.manager
    hass.states.async_set("switch.heater", "off")
    started = asyncio.Event()
    turned_off = asyncio.Event()

    async def turn_on(call):
        hass.states.async_set("switch.heater", "on")
        started.set()

    async def turn_off(call):
        hass.states.async_set("switch.heater", "off")
        turned_off.set()

    hass.services.async_register("switch", "turn_on", turn_on)
    hass.services.async_register("switch", "turn_off", turn_off)
    target = {"entity_id": "switch.heater"}
    pending = asyncio.create_task(
        hass.services.async_call(
            DOMAIN,
            "run_for",
            {
                "duration": "00:05:00",
                "start_sequence": [
                    {"action": "switch.turn_on", "target": target},
                    {"delay": "00:10:00"},
                ],
                "end_sequence": {"action": "switch.turn_off", "target": target},
            },
            blocking=True,
        )
    )
    try:
        async with asyncio.timeout(5):
            await started.wait()
            # Simulate another job's slow save. Only final bookkeeping
            # needs the queue lock when the durable marker already matches.
            async with manager._lock:
                pending.cancel()
                await turned_off.wait()
    finally:
        pending.cancel()
        with pytest.raises(asyncio.CancelledError):
            await pending
    assert hass.states.is_state("switch.heater", "off")
    assert await DeferredActionsStorage(hass).async_load() == ({}, [])

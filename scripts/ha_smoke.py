"""Exercise the actual integration across HA processes in throwaway profiles.

Run as an ordinary Linux user in a checkout with the v1.8.1 commit available.
Never accept a config path or run against an existing Home Assistant instance.
"""

from __future__ import annotations

import asyncio
import io
import json
import logging
import multiprocessing
import os
import shutil
import stat
import subprocess
import sys
import tarfile
import tempfile
from contextlib import contextmanager, suppress
from datetime import timedelta
from importlib.metadata import version
from pathlib import Path

from ha_harness import DOMAIN, ROOT, boot, prepare
from homeassistant.config_entries import ConfigEntryState
from homeassistant.const import RESTART_EXIT_CODE, __version__
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.signal import KEY_HA_STOP
from homeassistant.util import dt as dt_util

try:
    from homeassistant.helpers.target import TargetSelection
except ImportError:
    TargetSelection = None

PREVIOUS = "55330c9973b504c7478d1ba17d6cc6d65b73cc17"
QUEUE = ".storage/deferred_actions.jobs"
LEGACY_JOBS = {"Pending timer": "pending", "Paused timer": "paused", "History": "cancelled"}


def snapshot(profile: Path) -> dict:
    return json.loads((profile / QUEUE).read_bytes())


def statuses(profile: Path) -> dict[str, str]:
    return {item["name"]: item["status"] for item in snapshot(profile)["data"]["jobs"]}


async def call(hass: HomeAssistant, action: str, **data) -> dict:
    result = await hass.services.async_call(
        DOMAIN, action, data, blocking=True, return_response=True
    )
    return result["job"]


async def seed(manager):
    # The v1.8.1 service dispatcher is broken. Use the same entry point as its
    # working panel, including genuine v1.8.1 serialization and immediate saves.
    for name, state in LEGACY_JOBS.items():
        job = await manager.async_create(
            name=name,
            delay={"hours": 24},
            source="frontend",
            sequence=[{"action": "probe.record", "data": {"event": name}}],
        )
        if state == "paused":
            await manager.async_pause(job["id"])
        elif state == "cancelled":
            await manager.async_cancel(job["id"])


@contextmanager
def restricted(path: Path, permissions: int):
    """Simulate actual filesystem failures only within the new disposable profile."""
    previous = stat.S_IMODE(path.stat().st_mode)
    path.chmod(permissions)
    try:
        yield
    finally:
        path.chmod(previous)


async def unavailable_read(hass, entry, path):
    before = path.read_bytes()
    assert await hass.config_entries.async_unload(entry.entry_id)
    with restricted(path, 0):
        assert not await hass.config_entries.async_setup(entry.entry_id)
        assert entry.state is ConfigEntryState.SETUP_RETRY, entry.state
        assert not hass.services.has_service(DOMAIN, "create")
    assert path.read_bytes() == before
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.runtime_data.manager.available


async def storage_outage(hass, manager, path, calls):
    """Force a refused create, then an unavailable disk at the instant a job is due."""
    sequence = {"action": "probe.record", "data": {"event": "recovered"}}
    before = path.read_bytes()
    with restricted(path.parent, 0o500):
        try:
            await call(hass, "create", name="Rejected", delay="00:20:00", sequence=sequence)
        except ServiceValidationError as err:
            assert err.translation_key == "storage_unavailable", err
        else:
            raise AssertionError("An unconfirmed write was acknowledged")
        assert path.read_bytes() == before
        assert manager._retry_delay == 5
    await manager._async_retry_storage(dt_util.utcnow())
    assert not manager._retry_delay
    job = await call(hass, "create", name="Outage", delay="00:00:02", sequence=sequence)
    committed = path.read_bytes()
    done = asyncio.Event()
    release = manager.async_subscribe(
        lambda event: done.set() if event["event"] == "job_completed" else None
    )
    with restricted(path.parent, 0o500):
        # Wait for the real timer. Any busy loop will change the retry state,
        # publish events, or cause the outer timeout to fire.
        for _ in range(160):
            if manager._retry_delay:
                break
            await asyncio.sleep(0.05)
        assert manager._retry_delay == 5, manager._retry_delay
        retry = manager._cancel_next
        assert retry
        await asyncio.sleep(0.35)
        assert manager._cancel_next is retry
        assert path.read_bytes() == committed
        assert not calls
        assert manager.async_get(job_id=job["id"])["status"] == "pending"
    async with asyncio.timeout(12):
        await done.wait()
    release()
    assert not manager._retry_delay
    assert calls == [{"event": "recovered"}]
    assert all(j.name != "Rejected" for j in manager.jobs.values())


async def exercise_paired_helpers(hass: HomeAssistant, profile: Path, calls: list[dict]):
    """Use a real HA helper alongside the harness relay on every supported version."""
    helper = er.async_get(hass).async_get("input_boolean.paired")
    assert helper and hass.states.is_state(helper.entity_id, "off")
    timer = await call(
        hass,
        "run_for",
        name="Registry reference",
        start_action="input_boolean.turn_on",
        target={"entity_id": helper.id},
        duration="00:05:00",
    )
    assert hass.states.is_state(helper.entity_id, "on")
    assert timer["sequence"][0]["target"]["entity_id"] == [helper.entity_id]
    result = await call(hass, "execute_now", job_id=timer["id"])
    assert result["status"] == "completed" and hass.states.is_state(helper.entity_id, "off")

    # Test native device exclusions on HA versions that have the picker.
    # A missing exclusion would also energize switch.heater.
    if TargetSelection is not None and hasattr(TargetSelection({}), "exclude"):
        relay = er.async_get(hass).async_get("switch.heater")
        hass.states.async_set("switch.spare", "off")
        timer = await call(
            hass,
            "run_for",
            name="Exclude kitchen relay",
            duration=120,
            start_action="switch.turn_on",
            target={
                "area_id": "kitchen",
                "entity_id": ["switch.spare"],
                "exclude": {"device_id": [relay.device_id]},
            },
        )
        assert timer["sequence"][0]["target"] == {"entity_id": ["switch.spare"]}
        assert hass.states.is_state("switch.spare", "on")
        assert hass.states.is_state("switch.heater", "off")
        await call(hass, "execute_now", job_id=timer["id"])
        assert hass.states.is_state("switch.spare", "off")
        assert hass.states.is_state("switch.heater", "off")

    # The false condition interrupts a real script after two independent
    # effects. Disabled rows must not break either turn-off pairing.
    disabled = {"delay": "00:00:30", "enabled": "off"}
    try:
        await call(
            hass,
            "run_for",
            name="Interrupted pair",
            duration="00:05:00",
            start_sequence=[
                {"action": "switch.turn_on", "target": {"entity_id": "switch.heater"}},
                disabled,
                {"action": "input_boolean.turn_on", "data": {"entity_id": helper.entity_id}},
                {
                    "action": "probe.record",
                    "data": {
                        "relay": "{{ states('switch.heater') }}",
                        "helper": "{{ states('input_boolean.paired') }}",
                    },
                },
                {"condition": "state", "entity_id": "switch.heater", "state": "off"},
            ],
            end_sequence=[
                disabled,
                {"action": "switch.turn_off", "target": {"entity_id": "switch.heater"}},
                {"action": "input_boolean.turn_off", "target": {"entity_id": helper.id}},
            ],
        )
    except ServiceValidationError:
        pass
    else:
        raise AssertionError("An interrupted start cannot arm a timer")
    assert calls.pop() == {"relay": "on", "helper": "on"}
    assert hass.states.is_state("switch.heater", "off")
    assert hass.states.is_state(helper.entity_id, "off")
    assert "Interrupted pair" not in statuses(profile)


async def exercise(hass, entry, profile, calls):
    manager = entry.runtime_data.manager
    assert statuses(profile) == LEGACY_JOBS
    assert snapshot(profile)["minor_version"] == 4
    assert manager.async_get(name="Pending timer")["needs_review"]
    domain, describe = hass.data["logbook"].external_events["deferred_actions_job_created"]
    assert domain == DOMAIN
    assert describe(None) == {"name": "Deferred Actions", "message": "scheduled an action"}

    path = profile / QUEUE
    await unavailable_read(hass, entry, path)
    assert not manager.available
    manager = entry.runtime_data.manager
    # Let HA flush its one-second config entry and auth saves first, so that
    # taking .storage offline exercises the queue in isolation.
    await asyncio.sleep(1.5)
    assert (path.parent / "core.config_entries").is_file()
    await storage_outage(hass, manager, path, calls)

    job = await call(
        hass,
        "create",
        name="Templates",
        delay="00:20:00",
        conditions=[{"condition": "time", "after": "00:00:00"}],
        sequence={"action": "probe.record", "data": {"value": "{{ states('switch.heater') }}"}},
    )
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    assert manager._cancel_next is None and not manager.available
    manager = entry.runtime_data.manager
    result = await call(hass, "execute_now", job_id=job["id"])
    assert result["status"] == "completed", result
    assert calls.pop() == {"value": "off"}

    timer = await call(
        hass,
        "run_for",
        name="Area switch",
        start_action="switch.turn_on",
        target={"area_id": "kitchen"},
        duration="00:20:00",
    )
    assert hass.states.is_state("switch.heater", "on")
    assert timer["target_entities"] == ["switch.heater"]
    await call(hass, "execute_now", job_id=timer["id"])
    assert hass.states.is_state("switch.heater", "off")

    await exercise_paired_helpers(hass, profile, calls)

    # Simulate the timer being delivered well past a 30-minute grace period.
    late = await call(
        hass,
        "create",
        name="Sleep",
        delay="00:00:30",
        overdue_grace={"minutes": 30},
        sequence={"action": "probe.record"},
    )
    await manager._async_due_callback(dt_util.utcnow() + timedelta(hours=3))
    assert manager.async_get(job_id=late["id"])["status"] == "missed"
    assert calls == [{"event": "recovered"}]


async def interrupt(hass, profile, calls, name):
    """Interrupt a real HA script between two distinct actions."""
    job = await call(
        hass,
        "create",
        name=name,
        delay="01:00:00",
        sequence=[
            {"action": "probe.record", "data": {"event": "first"}},
            {"delay": "00:25:00"},
            {"action": "probe.record", "data": {"event": "never"}},
        ],
    )
    task = hass.async_create_background_task(
        call(hass, "execute_now", job_id=job["id"]), "Smoke test immediate execution"
    )
    for _ in range(500):
        if calls and calls[-1] == {"event": "first"}:
            break
        if task.done():
            raise AssertionError(task.result())
        await asyncio.sleep(0.01)
    assert calls[-1] == {"event": "first"}
    assert statuses(profile)[name] == "executing"
    if name == "Abrupt exit":
        # The parent validates the durable marker before and after the next boot.
        os._exit(0)
    await hass.async_stop()
    with suppress(asyncio.CancelledError):
        await task
    assert not any(c.get("event") == "never" for c in calls)
    assert statuses(profile)[name] == "failed"


async def interrupt_pair(hass: HomeAssistant, profile: Path, calls: list[dict]):
    """Exit during a second dispatch, with a third device still unreached."""
    hass.states.async_set("fan.vent", "off")
    hass.states.async_set("switch.pump", "off")

    async def turn_on(call):
        assert hass.states.is_state("switch.heater", "on")
        hass.states.async_set("fan.vent", "on")
        # This change belongs to another user, not the third start step.
        hass.states.async_set("switch.pump", "on")
        # Leave both the original interrupted script and this start on disk.
        await interrupt(hass, profile, calls, "Abrupt exit")

    async def unexpected(call):
        raise AssertionError("Recovery belongs to the next boot")

    hass.services.async_register("fan", "turn_on", turn_on)
    hass.services.async_register("fan", "turn_off", unexpected)
    await call(
        hass,
        "run_for",
        name="Interrupted start",
        duration="00:20:00",
        start_sequence=[
            {"service_template": "switch.turn_on", "target": {"entity_id": "switch.heater"}},
            {"action": "fan.turn_on", "target": {"entity_id": "fan.vent"}, "enabled": "{{ true }}"},
            {"action": "switch.turn_on", "target": {"entity_id": "switch.pump"}},
        ],
        end_sequence=[
            {
                "action": "switch.turn_off",
                "target": {"entity_id": ["switch.heater", "switch.pump"]},
            },
            {"action": "fan.turn_off", "target": {"entity_id": "fan.vent"}},
        ],
    )
    raise AssertionError("Expected the process to exit during the second start")


async def recover_pair(hass: HomeAssistant, entry):
    """Reconnect the three simulated devices with their states at process exit."""
    effects = []

    async def turn_off(call):
        for entity in call.data["entity_id"]:
            effects.append(entity)
            # A device can acknowledge the command before reporting its state.
            hass.loop.call_later(0.3, hass.states.async_set, entity, "off")

    finished = asyncio.Event()
    manager = entry.runtime_data.manager

    def observe(update):
        job = update.get("job", {})
        if job.get("name") == "Interrupted start" and job["status"] in {"completed", "failed"}:
            finished.set()

    unsubscribe = manager.async_subscribe(observe)
    # The fan service registers last, after the startup readiness check.
    for entity in ("switch.heater", "fan.vent", "switch.pump"):
        hass.states.async_set(entity, "on")
    hass.services.async_register("switch", "turn_off", turn_off)
    hass.services.async_register("fan", "turn_off", turn_off)
    try:
        async with asyncio.timeout(10):
            await finished.wait()
    finally:
        unsubscribe()
    assert manager.async_get(name="Interrupted start")["status"] == "completed"
    assert hass.states.is_state("switch.heater", "off")
    assert hass.states.is_state("fan.vent", "off")
    assert hass.states.is_state("switch.pump", "on")
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.runtime_data.manager.async_get(name="Interrupted start")["status"] == "completed"
    assert sorted(effects) == ["fan.vent", "switch.heater"]


async def request_restart(hass, profile):
    """Request a real HA restart only inside this disposable child process."""
    entities = ["input_boolean.paired", "switch.heater"]
    await call(
        hass,
        "run_for",
        name="Combined across restart",
        duration=1800,
        target={"entity_id": entities},
        panel_entities=entities,
        start_action="combined.turn_on",
        end_action="combined.turn_off",
    )
    assert all(hass.states.is_state(entity, "on") for entity in entities)
    for name, sequence in (
        (
            "Staggered pair",
            [
                {
                    "action": "switch.turn_off",
                    "target": {"entity_id": ["switch.early", "switch.second"]},
                }
            ],
        ),
        (
            "Notify then boiler",
            [
                {"action": "probe.record", "data": {"event": "notice"}},
                {"action": "switch.turn_off", "target": {"entity_id": "switch.boiler"}},
            ],
        ),
    ):
        await call(hass, "create", name=name, sequence=sequence, delay=1800)
    await call(
        hass,
        "create",
        name="Delayed relay",
        delay=1800,
        sequence={"action": "switch.turn_off", "target": {"entity_id": "switch.late"}},
    )
    await call(
        hass, "create", name="Restart HA", delay=1, sequence={"action": "homeassistant.restart"}
    )
    async with asyncio.timeout(30):
        while KEY_HA_STOP not in hass.data:
            if statuses(profile)["Restart HA"] == "failed":
                raise AssertionError("HA rejected the disposable restart")
            await asyncio.sleep(0.05)
        await hass.data[KEY_HA_STOP]
    assert hass.exit_code == RESTART_EXIT_CODE
    assert statuses(profile)["Restart HA"] == "completed"


async def arm_before_start(hass):
    """Anchor a persisted timer to startup independently of CI's process launch time."""
    [entry] = hass.config_entries.async_entries(DOMAIN)
    manager = entry.runtime_data.manager
    job = manager.async_get(name="Delayed relay")
    assert not manager.scheduler_active
    await manager.async_reschedule(job["id"], delay={"seconds": 3})


async def check_combined_end(hass, manager):
    """Reconnect both devices and fire the timer persisted by the previous process."""
    job = manager.async_get(name="Combined across restart")
    assert manager.jobs[job["id"]].combined_end
    await hass.services.async_call(
        "input_boolean", "turn_on", {"entity_id": "input_boolean.paired"}, blocking=True
    )
    hass.states.async_set("switch.heater", "on")
    finished = asyncio.Event()

    def observe(update):
        current = update.get("job", {})
        if current.get("id") == job["id"] and current["status"] in {"completed", "failed"}:
            finished.set()

    unsubscribe = manager.async_subscribe(observe)
    try:
        await manager.async_reschedule(job["id"], delay={"seconds": 1})
        async with asyncio.timeout(10):
            await finished.wait()
    finally:
        unsubscribe()
    assert manager.async_get(job_id=job["id"])["status"] == "completed"
    assert hass.states.is_state("input_boolean.paired", "off")
    assert hass.states.is_state("switch.heater", "off")


async def check_late_relay(hass, manager):
    """Deliver the state after the real post-start timer fires and check exactly one effect."""
    job_id = manager.async_get(name="Delayed relay")["id"]
    assert manager.jobs[job_id].execute_at > manager._activated_at
    effects = []

    async def turn_off(call):
        effects.extend(call.data["entity_id"])
        hass.states.async_set("switch.late", "off")

    hass.services.async_register("switch", "turn_off", turn_off)
    hass.states.async_set("switch.late", "unavailable")
    waiting = asyncio.Event()
    completed = asyncio.Event()

    def observe(update):
        job = update.get("job", {})
        if job.get("id") != job_id:
            return
        if job["waiting_for_targets"]:
            waiting.set()
        if job["status"] in {"completed", "failed", "missed"}:
            completed.set()

    unsubscribe = manager.async_subscribe(observe)
    try:
        observe({"job": manager.async_get(job_id=job_id)})
        async with asyncio.timeout(12):
            await waiting.wait()
            assert not effects and not completed.is_set()
            hass.states.async_set("switch.late", "on")
            await completed.wait()
    finally:
        unsubscribe()
    assert manager.async_get(job_id=job_id)["status"] == "completed"
    assert hass.states.is_state("switch.late", "off")
    assert effects == ["switch.late"]


async def check_staggered(hass, manager, profile, calls):
    """Reconnect targets six seconds apart, with the original jobs on disk."""
    devices = ["switch.early", "switch.second", "switch.boiler"]
    names = ("Staggered pair", "Notify then boiler")
    jobs = [manager.async_get(name=name)["id"] for name in names]
    finished = asyncio.Event()

    def observe(_update):
        if all(manager.jobs[key].status in ("completed", "failed", "missed") for key in jobs):
            finished.set()

    release = manager.async_subscribe(observe)
    sent = []
    failures = []

    @callback
    def failed(event):
        failures.append(event.data["job_id"])

    @callback
    def turn_off(call):
        for entity in call.data["entity_id"]:
            sent.append(entity)
            if hass.states.is_state(entity, "on"):
                hass.states.async_set(entity, "off")

    hass.services.async_register("switch", "turn_off", turn_off)
    unsubscribe = hass.bus.async_listen(f"{DOMAIN}_job_failed", failed)
    try:
        for entity in devices:
            hass.states.async_set(entity, "on" if entity == devices[0] else "unavailable")
        for job_id in jobs:
            await manager.async_reschedule(job_id, delay={"seconds": 1})
        await asyncio.sleep(6)
        assert all(manager.async_get(job_id=key)["waiting_for_targets"] for key in jobs)
        assert not calls and not sent
        for entity in devices[1:]:
            hass.states.async_set(entity, "on")
        async with asyncio.timeout(10):
            await finished.wait()
        await hass.async_block_till_done()
        assert all(statuses(profile)[name] == "completed" for name in names)
        assert all(hass.states.is_state(entity, "off") for entity in devices)
        assert sorted(sent) == sorted(devices)
        assert not failures and calls == [{"event": "notice"}]
        calls.clear()
    finally:
        release()
        unsubscribe()


async def run_stage(profile: Path, phase: str):
    hass, entry, calls = await boot(
        profile, prepare(profile), before_start=arm_before_start if phase == "restarted" else None
    )
    try:
        manager = entry.runtime_data.manager
        if phase == "seed":
            await seed(manager)
        elif phase == "upgrade":
            await exercise(hass, entry, profile, calls)
            await interrupt(hass, profile, calls, "Shutdown")
            return
        elif phase == "crash":
            assert manager.async_get(name="Shutdown")["status"] == "failed"
            assert not calls
            await interrupt_pair(hass, profile, calls)
        elif phase == "recover":
            for _ in range(500):
                if manager.async_get(name="Abrupt exit")["status"] == "failed":
                    break
                await asyncio.sleep(0.01)
            assert manager.async_get(name="Abrupt exit")["status"] == "failed"
            assert manager.async_get(name="Shutdown")["status"] == "failed"
            assert manager.async_get(name="Outage")["status"] == "completed"
            assert not manager.invalid_records
            await recover_pair(hass, entry)
            assert not entry.runtime_data.manager.invalid_records
            await request_restart(hass, profile)
        elif phase == "restarted":
            assert manager.async_get(name="Restart HA")["status"] == "completed"
            await check_combined_end(hass, manager)
            await check_late_relay(hass, manager)
            await check_staggered(hass, manager, profile, calls)
        elif phase == "rollback":
            assert not manager.invalid_records
            assert {j.name: j.status.value for j in manager.jobs.values()} == LEGACY_JOBS
            await manager.async_create(
                name="After rollback",
                delay={"hours": 1},
                source="frontend",
                sequence=[{"action": "probe.record"}],
            )
        elif phase == "upgrade-again":
            assert not manager.invalid_records
            assert manager.async_get(name="After rollback")["status"] == "pending"
            assert snapshot(profile)["minor_version"] == 4
        else:
            raise ValueError(phase)
        assert not calls
    finally:
        # Keep a failed assertion from leaving the recorder thread running
        # until the outer process timeout. The crash stage uses os._exit.
        if hass.is_running:
            await hass.async_stop()


def worker(profile: Path, phase: str):
    logging.basicConfig(level=logging.WARNING)
    asyncio.run(run_stage(profile, phase))


def run(profile: Path, phase: str):
    print(f"HA {__version__} | {phase}", flush=True)
    child = multiprocessing.get_context("spawn").Process(target=worker, args=(profile, phase))
    child.start()
    child.join(120)
    if child.is_alive():
        child.kill()
        child.join()
        raise TimeoutError(phase)
    if child.exitcode:
        raise RuntimeError(f"Child failed during {phase}")


def main():
    if not sys.platform.startswith("linux") or os.geteuid() == 0:
        raise RuntimeError("The permission checks require an unprivileged Linux user")
    print(f"Testing HA {__version__}, frontend {version('home-assistant-frontend')}", flush=True)
    with (
        tempfile.TemporaryDirectory(prefix="deferred-ha-") as old,
        tempfile.TemporaryDirectory(prefix="deferred-ha-") as new,
        tempfile.TemporaryDirectory(prefix="deferred-src-") as source,
    ):
        previous, profile = Path(old), Path(new)
        # Pin the exact baseline under test. Only materialize its custom component.
        archive = subprocess.check_output(
            ["git", "archive", PREVIOUS, f"custom_components/{DOMAIN}"], cwd=ROOT
        )
        with tarfile.open(fileobj=io.BytesIO(archive)) as files:
            files.extractall(source, filter="data")
        prepare(previous, source=Path(source))
        prepare(profile)
        run(previous, "seed")
        assert statuses(previous) == LEGACY_JOBS
        assert snapshot(previous)["minor_version"] == 3
        original = (previous / QUEUE).read_bytes()
        shutil.copyfile(previous / QUEUE, profile / QUEUE)
        run(profile, "upgrade")
        backup = profile / (QUEUE + ".v1.3.bak")
        assert backup.read_bytes() == original
        assert not backup.stat().st_mode & 0o077
        assert statuses(profile)["Shutdown"] == "failed"
        run(profile, "crash")
        assert statuses(profile)["Abrupt exit"] == "executing"
        assert statuses(profile)["Interrupted start"] == "executing"
        marker = next(
            job["linkage"]
            for job in snapshot(profile)["data"]["jobs"]
            if job["name"] == "Interrupted start"
        )
        assert marker["phase"] == "starting"
        assert marker["recovery"] == [
            {"action": "switch.turn_off", "target": {"entity_id": ["switch.heater"]}},
            {"action": "fan.turn_off", "target": {"entity_id": ["fan.vent"]}},
        ]
        run(profile, "recover")
        assert statuses(profile)["Interrupted start"] == "completed"
        assert statuses(profile)["Abrupt exit"] == "failed"
        assert statuses(profile)["Restart HA"] == "completed"
        run(profile, "restarted")
        assert statuses(profile)["Delayed relay"] == "completed"
        assert backup.read_bytes() == original
        # Both processes have stopped. Restore the original snapshot and boot
        # the previous integration on the same release of HA.
        shutil.copyfile(backup, previous / QUEUE)
        run(previous, "rollback")
        assert statuses(previous) == {**LEGACY_JOBS, "After rollback": "pending"}
        changed = (previous / QUEUE).read_bytes()
        shutil.copyfile(previous / QUEUE, profile / QUEUE)
        run(profile, "upgrade-again")
        assert backup.read_bytes() == original
        [dated] = profile.glob(QUEUE + ".v1.3.*.bak")
        assert dated.read_bytes() == changed and not dated.stat().st_mode & 0o077
    print(
        f"PASS HA {__version__}: upgrade, I/O, actions, restart, rollback and re-upgrade",
        flush=True,
    )


if __name__ == "__main__":
    main()

"""Go through HA's service registry, including optional and absent responses."""

import asyncio
from copy import deepcopy
from datetime import timedelta

import pytest
import voluptuous as vol
import yaml
from homeassistant.core import Context, callback
from homeassistant.exceptions import ServiceValidationError, Unauthorized
from homeassistant.setup import async_setup_component

from custom_components.deferred_actions.const import DOMAIN
from custom_components.deferred_actions.services import SERVICE_NAMES

CREATE = {"name": "Probe", "delay": {"minutes": 10}, "sequence": [{"action": "probe.record"}]}


@pytest.mark.parametrize("response", [True, False])
async def test_registered_actions(hass, entry, recorded, hass_admin_user, response):
    manager = entry.runtime_data.manager
    ctx = Context(user_id=hass_admin_user.id)
    invoked = set()

    async def call(operation, **data):
        result = await hass.services.async_call(
            DOMAIN, operation, deepcopy(data), blocking=True, return_response=response, context=ctx
        )
        invoked.add(operation)
        if response:
            assert isinstance(result, dict)
        else:
            assert result is None
        return result

    created = await call("create", **CREATE)
    assert len(manager.jobs) == 1
    job = next(iter(manager.jobs.values()))
    if response:
        assert created["job"]["id"] == job.id
    target = {"job_id": job.id}
    fetched = await call("get", **target)
    listed = await call("list")
    if response:
        assert fetched["job"]["id"] == listed["jobs"][0]["id"] == job.id
        assert listed["count"] == 1
    await call("update", **target, name="Edited")
    assert job.name == "Edited"
    await call("pause", **target)
    assert job.status == "paused"
    await call("resume", **target)
    assert job.status == "pending"
    before = job.execute_at
    await call("reschedule", **target, delay={"minutes": 40})
    assert job.execute_at > before
    before = job.execute_at
    await call("extend", **target, duration={"minutes": -5})
    assert job.execute_at == before - timedelta(minutes=5)
    await call("snooze", **target, duration={"minutes": 5})
    assert job.execute_at == before
    await call("duplicate", **target, delay={"minutes": 20})
    duplicate = next(other for other in manager.jobs.values() if other.id != job.id)
    await call("cancel", job_id=duplicate.id)
    assert duplicate.status == "cancelled"
    await call("delete", job_id=duplicate.id)
    assert duplicate.id not in manager.jobs
    await call("execute_now", **target)
    assert job.status == "completed" and len(recorded) == 1
    await call(
        "create_safe",
        name="Safe",
        action="switch.turn_off",
        target_entities="switch.probe",
        delay={"minutes": 10},
    )
    assert len(manager.jobs) == 2
    run = await call(
        "run_for",
        duration={"minutes": 5},
        start_sequence=[{"action": "probe.record", "data": {"phase": "start"}}],
        end_sequence=[{"action": "probe.record", "data": {"phase": "end"}}],
    )
    assert len(recorded) == 2 and recorded[-1].data["phase"] == "start"
    assert len(manager.jobs) == 3
    if response:
        assert run["job"]["sequence"][0]["data"]["phase"] == "end"
    await call("cancel_all", statuses=["pending"], confirm_bulk=True)
    assert manager.summary()["counts"]["cancelled"] == 2
    await call("delete_history", statuses=["cancelled"], confirm_bulk=True)
    assert list(manager.jobs) == [job.id]
    manager.update_options({"history_enabled": False})
    await call("cleanup_history")
    assert not manager.jobs
    await call(
        "create",
        name="Stop me",
        sequence=[{"delay": {"hours": 1}}, {"action": "probe.record"}],
        delay={"minutes": 10},
    )
    running = next(iter(manager.jobs.values()))
    started = asyncio.Event()

    @callback
    def mark_started(event):
        started.set()

    hass.bus.async_listen_once(f"{DOMAIN}_job_started", mark_started)
    task = asyncio.create_task(call("execute_now", job_id=running.id))
    async with asyncio.timeout(5):
        await started.wait()
        await call("stop", job_id=running.id)
        await task
    assert running.status == "cancelled" and len(recorded) == 2
    assert invoked == set(SERVICE_NAMES)


async def test_registry_validation_and_permissions(hass, entry, hass_read_only_user):
    for name in SERVICE_NAMES:
        with pytest.raises(vol.Invalid):
            await hass.services.async_call(DOMAIN, name, {"typo": 1}, blocking=True)
    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(DOMAIN, "create", {**CREATE, "delay": {}}, blocking=True)
    ctx = Context(user_id=hass_read_only_user.id)
    for name, data in [
        ("create", CREATE),
        ("list", {}),
        ("update", {"job_id": "missing", "name": "No"}),
        ("execute_now", {"job_id": "missing"}),
    ]:
        with pytest.raises(Unauthorized):
            await hass.services.async_call(DOMAIN, name, data, blocking=True, context=ctx)


async def test_automation_calls_registered_action(hass, entry, recorded):
    config = yaml.safe_load("""
automation:
  - alias: Schedule from HA
    trigger:
      - platform: event
        event_type: probe_requested
    action:
      - action: deferred_actions.create
        data:
          name: From automation
          delay:
            minutes: 5
          sequence:
            - action: probe.record
""")
    assert await async_setup_component(hass, "automation", config)
    await hass.async_block_till_done()
    hass.bus.async_fire("probe_requested")
    await hass.async_block_till_done()
    (job,) = entry.runtime_data.manager.jobs.values()
    assert job.name == "From automation"
    assert job.attribution["created_by_user_id"] is None
    assert not recorded

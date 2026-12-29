"""Check real startup, delayed timer and recovery behavior."""

import asyncio
from datetime import timedelta

import pytest
from homeassistant.core import CoreState, callback
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.deferred_actions.const import DOMAIN
from custom_components.deferred_actions.models import DeferredJob, JobStatus, utc_now
from custom_components.deferred_actions.storage import DeferredActionsStorage


def overdue(key, **overrides):
    now = utc_now()
    return DeferredJob(
        id=key,
        name=key,
        created_at=now - timedelta(hours=4),
        modified_at=now - timedelta(hours=3),
        execute_at=now - timedelta(hours=2),
        sequence=[{"action": "probe.record"}],
        **overrides,
    )


async def test_real_startup_delivers_missed_and_does_not_wait_for_long_script(hass, recorded):
    store = DeferredActionsStorage(hass)
    await store.async_load()
    missed = overdue("missed", overdue_policy="skip")
    running = overdue("interrupted", status=JobStatus.EXECUTING)
    long = overdue("long", overdue_policy="execute")
    long.sequence = [
        {"delay": {"milliseconds": 1}},
        {"action": "probe.mark"},
        {"wait_template": "{{ is_state('switch.probe', 'off') }}"},
    ]
    await store.async_save({job.id: job for job in (missed, long, running)})
    entered = asyncio.Event()
    done = asyncio.Event()
    noticed = asyncio.Event()

    async def mark(call):
        assert hass.state is CoreState.running
        entered.set()

    async def notice(call):
        recorded.append(call)
        noticed.set()

    hass.services.async_register("probe", "mark", mark)
    hass.services.async_register("probe", "notice", notice)

    @callback
    def completed(event):
        done.set()

    hass.bus.async_listen(f"{DOMAIN}_job_completed", completed)
    hass.set_state(CoreState.not_running)
    entry = MockConfigEntry(domain=DOMAIN, title="Deferred Actions", data={})
    entry.add_to_hass(hass)
    async with asyncio.timeout(10):
        assert await hass.config_entries.async_setup(entry.entry_id)
        manager = entry.runtime_data.manager
        assert not manager.scheduler_active
        assert not entered.is_set() and not recorded
        assert manager.jobs[missed.id].status == "pending"
        assert await async_setup_component(
            hass,
            "automation",
            {
                "automation": [
                    {
                        "alias": "Report missed",
                        "trigger": [{"platform": "event", "event_type": f"{DOMAIN}_job_missed"}],
                        "action": [
                            {
                                "action": "probe.notice",
                                "data": {"job": "{{ trigger.event.data.job_id }}"},
                            }
                        ],
                    }
                ]
            },
        )
        await hass.async_start()
        try:
            await entered.wait()
            await noticed.wait()
            await hass.async_block_till_done()
            assert manager.jobs[running.id].status == "failed"
            assert manager.jobs[long.id].status == "executing"
            assert manager.jobs[missed.id].status == "missed"
        finally:
            hass.states.async_set("switch.probe", "off")
        await done.wait()
        assert await hass.config_entries.async_reload(entry.entry_id)
        await hass.async_block_till_done()
        assert [call.data["job"] for call in recorded] == ["missed"]


@pytest.mark.parametrize(
    ("policy", "late", "expected"),
    [
        ("execute_within_grace", 170 * 60, "missed"),
        ("execute_within_grace", 30 * 60, "completed"),
        ("execute_within_grace", 30 * 60 + 1, "missed"),
        ("skip", 2, "completed"),
        ("skip", 3, "missed"),
        ("execute", 170 * 60, "completed"),
    ],
)
async def test_timer_uses_real_wall_time(hass, entry, recorded, freezer, policy, late, expected):
    manager = entry.runtime_data.manager
    job = await manager.async_create(
        name="Late",
        sequence=[{"action": "probe.record"}],
        delay={"minutes": 5},
        overdue_policy=policy,
        overdue_grace={"minutes": 30},
    )
    stored = manager.jobs[job["id"]]
    scheduled = stored.execute_at
    freezer.move_to(scheduled + timedelta(seconds=late))
    await manager._async_due_callback(scheduled)
    assert stored.status == expected
    assert len(recorded) == (expected == "completed")


async def test_unloaded_entry_does_not_activate_on_start(hass, recorded):
    store = DeferredActionsStorage(hass)
    await store.async_load()
    await store.async_save({"stale": overdue("stale", overdue_policy="execute")})
    hass.set_state(CoreState.not_running)
    entry = MockConfigEntry(domain=DOMAIN, title="Deferred Actions", data={})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    manager = entry.runtime_data.manager
    assert await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_start()
    await hass.async_block_till_done()
    assert not manager.scheduler_active and not recorded

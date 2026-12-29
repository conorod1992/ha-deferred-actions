"""A run_for start has a durable key before its end timer is published."""

import asyncio

import pytest
from homeassistant.exceptions import ServiceValidationError

from custom_components.deferred_actions.const import DOMAIN
from custom_components.deferred_actions.models import ConflictError


async def call(hass, operation, **data):
    return await hass.services.async_call(
        DOMAIN, operation, data, blocking=True, return_response=True
    )


@pytest.mark.parametrize(
    ("first_mode", "second_mode"),
    [
        ("keep_all", "reject_same_key"),
        ("keep_all", "replace_same_key"),
        ("keep_all", "cancel_same_key"),
        ("reject_same_key", "keep_all"),
        ("replace_same_key", "keep_all"),
        ("keep_all", "keep_all"),
    ],
)
async def test_key_during_start(hass, entry, recorded, first_mode, second_mode):
    started = asyncio.Event()
    release = asyncio.Event()

    async def hold(call):
        started.set()
        await release.wait()

    hass.services.async_register("probe", "hold", hold)
    manager = entry.runtime_data.manager
    pending = asyncio.create_task(
        call(
            hass,
            "run_for",
            job_key="heating",
            conflict_mode=first_mode,
            start_sequence={"action": "probe.hold"},
            end_sequence={"action": "probe.record"},
            duration="00:20:00",
        )
    )
    conflicts = first_mode != "keep_all" or second_mode != "keep_all"
    async with asyncio.timeout(5):
        try:
            await started.wait()
            assert manager._start_intents and not manager.jobs
            create = call(
                hass,
                "create",
                name="Another",
                delay="00:03:00",
                sequence={"action": "probe.record"},
                job_key="heating",
                conflict_mode=second_mode,
            )
            if conflicts:
                with pytest.raises(ServiceValidationError):
                    await create
            else:
                await create
        finally:
            release.set()
            await pending
    assert len(manager.jobs) == (1 if conflicts else 2)
    assert not manager._create_reservations and not manager._start_intents


async def test_update_cannot_adopt_starting_key(hass, entry, recorded):
    manager = entry.runtime_data.manager
    original = await manager.async_create(
        name="Original", sequence=[{"action": "probe.record"}], delay={"minutes": 1}
    )
    prepared = await manager.async_prepare_create(
        name="Starting",
        job_key="heating",
        sequence=[{"action": "probe.record"}],
        linkage={"operation": "run_for"},
        delay={"minutes": 10},
    )
    await manager.async_record_start(prepared, [])
    with pytest.raises(ConflictError):
        await manager.async_update(original["id"], job_key="heating")
    await manager.async_commit_create(prepared)
    assert manager.jobs[original["id"]].job_key is None


async def test_recheck_before_first_effect_if_key_taken_during_preparation(hass, entry, recorded):
    manager = entry.runtime_data.manager
    options = {
        "sequence": [{"action": "probe.record"}],
        "delay": {"minutes": 10},
        "job_key": "heating",
    }
    prepared = await manager.async_prepare_create(
        name="Starting",
        conflict_mode="reject_same_key",
        linkage={"operation": "run_for"},
        **options,
    )
    existing = await manager.async_create(name="Raced", conflict_mode="keep_all", **options)
    with pytest.raises(ConflictError):
        await manager.async_record_start(prepared, [])
    await manager.async_abort_create(prepared)
    assert not manager._start_intents and not manager._create_reservations
    assert list(manager.jobs) == [existing["id"]]

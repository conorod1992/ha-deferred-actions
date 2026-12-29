"""Regression tests for replacement provenance and run-for timing."""

import asyncio
from datetime import UTC, datetime
from unittest.mock import AsyncMock, MagicMock, call, patch

import pytest

from custom_components.deferred_actions.manager import DeferredActionsManager
from custom_components.deferred_actions.services import async_run_for


@pytest.fixture
async def manager(hass, mock_storage):
    hass.states.async_set("light.probe", "off")
    hass.services.async_register("light", "turn_off", AsyncMock())
    item = DeferredActionsManager(hass, {})
    await item.async_initialize()
    item.async_activate(hass)
    yield item
    await item.async_unload()


async def create(manager, **kwargs):
    with (
        patch(
            "custom_components.deferred_actions.manager.async_validate_sequence",
            AsyncMock(side_effect=lambda _hass, value: value),
        ),
        patch(
            "custom_components.deferred_actions.manager.async_validate_conditions",
            AsyncMock(side_effect=lambda _hass, value: value or []),
        ),
    ):
        return await manager.async_create(
            name=kwargs.pop("name", "Test"),
            delay=kwargs.pop("delay", {"minutes": 20}),
            sequence=kwargs.pop(
                "sequence", [{"action": "light.turn_off", "target": {"entity_id": ["light.probe"]}}]
            ),
            **kwargs,
        )


async def test_replace_same_key_refreshes_provenance(manager) -> None:
    first = await create(
        manager,
        name="Original",
        job_key="shared-key",
        source="automation",
        attribution={"source": "automation", "request": "old"},
        linkage={"operation": "original"},
    )

    replacement_attribution = {"source": "service", "request": "new"}
    replacement_linkage = {
        "operation": "run_for",
        "start_action": "light.turn_on",
        "end_action": "light.turn_off",
    }
    replaced = await create(
        manager,
        name="Replacement",
        job_key="shared-key",
        conflict_mode="replace_same_key",
        source="service",
        attribution=replacement_attribution,
        linkage=replacement_linkage,
    )

    assert replaced["id"] == first["id"]
    assert replaced["created_at"] == first["created_at"]
    assert replaced["source"] == "service"
    assert replaced["attribution"] == replacement_attribution
    assert replaced["linkage"] == replacement_linkage


async def test_run_for_rebases_duration_after_start_sequence(manager) -> None:
    duration = {"minutes": 5}
    preflight_execute_at = datetime(2026, 8, 31, 12, 5, tzinfo=UTC)
    rebased_execute_at = datetime(2026, 8, 31, 12, 7, tzinfo=UTC)
    calculate_time = MagicMock(side_effect=[preflight_execute_at, rebased_execute_at])
    validators = AsyncMock(side_effect=lambda _hass, value: value)
    script = MagicMock()

    async def run_start(*_args, **_kwargs) -> None:
        assert calculate_time.call_count == 1
        assert not manager.jobs
        assert len(manager._start_intents) == 1

    script.return_value.async_run = AsyncMock(side_effect=run_start)

    with (
        patch.object(manager, "_calculate_time", calculate_time),
        patch("homeassistant.helpers.script.Script", script),
        patch("custom_components.deferred_actions.executor.async_compile_sequence", validators),
        patch("custom_components.deferred_actions.manager.async_validate_sequence", validators),
    ):
        result = await async_run_for(
            manager,
            {
                "duration": duration,
                "start_sequence": [
                    {"action": "light.turn_on", "target": {"entity_id": ["light.probe"]}}
                ],
                "end_sequence": [
                    {"action": "light.turn_off", "target": {"entity_id": ["light.probe"]}}
                ],
                "job_key": "run-for-timing",
            },
            attribution={"source": "service"},
        )

    assert calculate_time.call_args_list == [call(None, duration), call(None, duration)]
    assert result["execute_at"] == "2026-08-31T12:07:00Z"


def _pair(*, wait=False):
    steps = [{"action": "light.turn_on", "target": {"entity_id": ["light.probe"]}}]
    if wait:
        steps.append({"delay": {"seconds": 30}})
    return {
        "duration": {"minutes": 5},
        "start_sequence": steps,
        "end_sequence": [{"action": "light.turn_off", "target": {"entity_id": ["light.probe"]}}],
        "job_key": "run-for-light",
        "conflict_mode": "reject_same_key",
    }


@pytest.mark.parametrize("failure", ["already_on", "commit", "cancel"])
async def test_run_for_compensation_through_ha(manager, failure) -> None:
    """Exercise the real HA script and service registry, including cancellation."""
    hass = manager.hass
    calls = []
    started = asyncio.Event()
    if failure == "already_on":
        hass.states.async_set("light.probe", "on")

    async def change(call):
        assert call.data["entity_id"] == ["light.probe"]
        calls.append(call.service)
        if call.service == "turn_on":
            hass.states.async_set("light.probe", "on")
            started.set()
            if failure == "already_on":
                raise RuntimeError("start failed")
        else:
            hass.states.async_set("light.probe", "off")

    hass.services.async_register("light", "turn_on", change)
    hass.services.async_register("light", "turn_off", change)
    run = async_run_for(manager, _pair(wait=failure == "cancel"), attribution={"source": "service"})
    if failure == "commit":
        with (
            patch.object(
                manager, "async_commit_create", side_effect=OSError("storage unavailable")
            ),
            pytest.raises(OSError, match="storage unavailable"),
        ):
            await run
    elif failure == "cancel":
        task = asyncio.create_task(run)
        async with asyncio.timeout(5):
            await started.wait()
            task.cancel()
            with pytest.raises(asyncio.CancelledError):
                await task
    else:
        with pytest.raises(RuntimeError, match="start failed"):
            await run

    if failure == "already_on":
        assert calls == ["turn_on"]
        assert hass.states.is_state("light.probe", "on")
    else:
        assert calls == ["turn_on", "turn_off"]
        assert hass.states.is_state("light.probe", "off")
        assert not manager.jobs
    assert not manager._create_reservations
    assert not manager._start_intents

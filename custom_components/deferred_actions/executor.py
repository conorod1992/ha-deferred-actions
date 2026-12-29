"""Compile immutable, JSON-safe config through both HA validation stages."""

from __future__ import annotations

import json
import logging
from copy import deepcopy
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers import condition
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.script import Script, async_validate_actions_config
from homeassistant.helpers.typing import ConfigType

from .access import execution_context
from .const import DOMAIN
from .models import DeferredJob, InvalidActionError, InvalidConditionError, normalize_conditions

_LOGGER = logging.getLogger(__name__)


async def async_compile_sequence(
    hass: HomeAssistant, sequence: list[ConfigType]
) -> list[ConfigType]:
    """Compile raw config into HA runtime objects without mutating saved jobs."""
    if not isinstance(sequence, list) or not sequence:
        raise InvalidActionError("sequence must contain at least one action")
    try:
        json.dumps(sequence, allow_nan=False)
        actions = cv.SCRIPT_SCHEMA(deepcopy(sequence))
        return await async_validate_actions_config(hass, actions)
    except Exception as err:
        raise InvalidActionError(f"Invalid action sequence: {err}") from err


async def async_validate_sequence(
    hass: HomeAssistant, sequence: list[ConfigType]
) -> list[ConfigType]:
    """Validate at ingress and return only the original, persistable data."""
    await async_compile_sequence(hass, sequence)
    return deepcopy(sequence)


async def _async_compile_conditions(hass: HomeAssistant, conditions: list[ConfigType]) -> list:
    if not isinstance(conditions, list):
        raise InvalidConditionError("conditions must be a list")
    try:
        json.dumps(conditions, allow_nan=False)
        parsed = cv.CONDITIONS_SCHEMA(deepcopy(conditions))
        return await condition.async_validate_conditions_config(hass, parsed)
    except Exception as err:
        raise InvalidConditionError(f"Invalid execution conditions: {err}") from err


async def async_validate_conditions(
    hass: HomeAssistant, conditions: list[ConfigType] | None
) -> list[ConfigType]:
    """Validate normal Home Assistant conditions while persisting JSON-safe input."""
    if conditions is None:
        return []
    normalized = normalize_conditions(conditions)
    await _async_compile_conditions(hass, normalized)
    return deepcopy(normalized)


def _variables(job: DeferredJob) -> dict[str, Any]:
    return {
        "deferred_action": {
            "id": job.id,
            "name": job.name,
            "scheduled_for": job.execute_at.isoformat(),
            "created_at": job.created_at.isoformat(),
            "job_key": job.job_key,
            "tags": list(job.tags),
        }
    }


async def async_conditions_pass(hass: HomeAssistant, job: DeferredJob) -> bool:
    """Revalidate and evaluate a job's conditions immediately before execution."""
    if not job.conditions:
        return True
    validated = await _async_compile_conditions(hass, job.conditions)
    checker = await condition.async_conditions_from_config(
        hass, validated, _LOGGER, f"Deferred action conditions: {job.name}"
    )
    return checker(_variables(job))


async def async_execute_job(hass: HomeAssistant, job: DeferredJob) -> None:
    """Execute a job through Home Assistant's script engine."""
    sequence = await async_compile_sequence(hass, job.sequence)
    script = Script(
        hass,
        sequence,
        f"Deferred action: {job.name}",
        DOMAIN,
        script_mode="parallel",
        max_runs=1,
    )
    await script.async_run(_variables(job), context=execution_context(job))

"""Compile immutable, JSON-safe config through both HA validation stages."""

from __future__ import annotations

import asyncio
import logging
from collections.abc import Awaitable, Callable
from contextvars import ContextVar
from copy import deepcopy
from typing import Any
from weakref import ReferenceType, ref

from homeassistant.const import STATE_UNAVAILABLE
from homeassistant.core import Context, HomeAssistant, callback
from homeassistant.helpers import condition
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.event import async_track_state_change_event
from homeassistant.helpers.script import (
    DATA_SCRIPTS,
    Script,
    ScriptRunResult,
    async_validate_actions_config,
)
from homeassistant.helpers.trace import (
    StopReason,
    script_execution_cv,
    script_execution_get,
    trace_cv,
    trace_id_cv,
    trace_path_stack_cv,
    trace_stack_cv,
    variables_cv,
)
from homeassistant.helpers.typing import ConfigType

from .access import execution_context
from .const import DOMAIN
from .models import (
    DeferredJob,
    ExecutionFailedError,
    InvalidActionError,
    InvalidConditionError,
    normalize_conditions,
    validate_json,
)
from .targets import (
    inspect_targets,
    known_entity_action,
    validate_reload_targets,
    validate_required_targets,
)

_LOGGER = logging.getLogger(__name__)
active_script: ContextVar[ReferenceType[Script] | None] = ContextVar(
    "deferred_active_script", default=None
)


def dispatched_shutdown(job: DeferredJob) -> bool:
    """Only give the initiating service time to finish, never preceding steps."""
    last = job.sequence[-1]
    action = last.get("action") or last.get("service") or last.get("service_template")
    if not isinstance(action, str) or action.lower() not in {
        "homeassistant.restart",
        "homeassistant.stop",
    }:
        return False
    trace = trace_cv.get()
    if not trace or not (steps := trace.get(str(len(job.sequence) - 1))):
        return False
    params = steps[-1].as_dict().get("result", {}).get("params", {})
    return (params.get("domain"), params.get("service")) == tuple(action.lower().split("."))


async def async_compile_sequence(
    hass: HomeAssistant, sequence: list[ConfigType]
) -> list[ConfigType]:
    """Compile raw config into HA runtime objects without mutating saved jobs."""
    if not isinstance(sequence, list) or not sequence:
        raise InvalidActionError("sequence must contain at least one action")
    try:
        validate_json(sequence)
        actions = cv.SCRIPT_SCHEMA(deepcopy(sequence))
        validate_reload_targets(hass, sequence)
        validate_required_targets(hass, sequence)
        return await async_validate_actions_config(hass, actions)
    except InvalidActionError:
        raise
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
        validate_json(conditions)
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


async def async_conditions_pass(
    hass: HomeAssistant,
    job: DeferredJob,
    *,
    before_check: Callable[[], Awaitable[None]] | None = None,
) -> bool:
    """Revalidate and evaluate a job's conditions immediately before execution."""
    if not job.conditions:
        return True
    validated = await _async_compile_conditions(hass, job.conditions)
    checker = await condition.async_conditions_from_config(
        hass, validated, _LOGGER, f"Deferred action conditions: {job.name}"
    )
    try:
        # Preparing a condition can load an integration and yield. Recheck
        # the caller's authority and deadline before reading state or templates.
        if before_check is not None:
            await before_check()
        return checker(_variables(job))
    finally:
        if unload := getattr(checker, "async_unload", None):
            unload()


class ScriptAborted(Exception):
    """HA stopped a script early, for example on a false condition step."""


async def _async_release_script(hass: HomeAssistant, script: Script) -> None:
    """Drop this one-shot script and its cached templates after every outcome."""
    if unload := getattr(type(script), "async_unload", None):
        await unload(script)
        return
    # HA 2024.12 keeps strong references to top-level scripts and has no
    # unload API. Remove only our instance. That version also installs a new
    # shutdown listener whenever the list is empty, so leave a single empty
    # script with no job data if there are no other scripts in the system.
    registry = hass.data.get(DATA_SCRIPTS)
    if isinstance(registry, list):
        for index, record in enumerate(registry):
            if record["instance"] is script:
                if len(registry) == 1:
                    Script(hass, [], "Deferred Actions", DOMAIN, logger=_LOGGER)
                del registry[index]
                break
    elif isinstance(registry, dict) and registry.get(id(script), {}).get("instance") is script:
        del registry[id(script)]


async def async_run_script(
    hass: HomeAssistant, script: Script, *, reached: set[int] | None = None, **kwargs: Any
) -> ScriptRunResult | None:
    """Capture only this script's stop reason without leaking into caller traces."""
    # HA gives a false condition and an explicit error stop the same
    # "aborted" reason. Inspect only steps executed in this invocation.
    trace = {}
    tokens = [
        trace_cv.set(trace),
        trace_path_stack_cv.set(None),
        trace_stack_cv.set(None),
        trace_id_cv.set(None),
        variables_cv.set(None),
        script_execution_cv.set(StopReason()),
    ]
    current = active_script.set(ref(script))
    try:
        result = await script.async_run(**kwargs)
        reason = script_execution_get()
    finally:
        active_script.reset(current)
        for token in reversed(tokens):
            token.var.reset(token)
        await _async_release_script(hass, script)
    if reason == "aborted":
        for steps in trace.values():
            for step in steps:
                details = step.as_dict().get("result", {})
                if "stop" in details and details.get("error") is True:
                    raise ExecutionFailedError(
                        str(details["stop"]) or "Script stopped with an error"
                    )
        raise ScriptAborted("Action sequence stopped early, for example on a false condition step")
    if reason not in {None, "finished"}:
        raise ExecutionFailedError(f"Action sequence stopped ({reason})")
    if reached is not None:
        # HA records service parameters on the step it actually dispatched.
        # Nested paths, disabled steps and steps after a stop cannot count.
        for path, steps in trace.items():
            if path.isdecimal() and any(
                (step.as_dict().get("result") or {}).get("params") for step in steps
            ):
                reached.add(int(path))
    return result


async def async_run_recovery(
    hass: HomeAssistant, sequence: list[ConfigType], context: Context | None
) -> None:
    """Preserve the original exception when a compensation fails."""
    for result in await _async_turn_off_each(hass, sequence, context):
        if isinstance(result, BaseException):
            raise result


async def _async_turn_off_each(
    hass: HomeAssistant, sequence: list[ConfigType], context: Context | None
) -> list[BaseException | None]:
    """Attempt each generated turn-off independently, once per service domain.

    Never use parallel dispatch for an ordinary user sequence. Recovery is a
    bounded set of validated literal turn-offs with no ordering dependencies.
    """

    async def turn_off(step: ConfigType) -> None:
        script = Script(hass, [step], "Deferred Actions run-for turn-off", DOMAIN)
        await async_run_script(hass, script, context=context)

    return await asyncio.gather(*(turn_off(step) for step in sequence), return_exceptions=True)


async def async_execute_job(
    hass: HomeAssistant, job: DeferredJob, *, before_run: Callable[[], Awaitable[None]]
) -> str | None:
    """Execute a job through Home Assistant's script engine."""
    sequence = await async_compile_sequence(hass, job.sequence)
    # Validation can yield while HA loads an integration. Recheck authority
    # and time before the first effect, never between steps of a running job.
    await before_run()
    active_count = sum(step.get("enabled", True) is not False for step in sequence)
    if not active_count:
        raise ScriptAborted("All action steps are disabled")
    targets = inspect_targets(hass, job.sequence)
    if targets.warning and not targets.ready and active_count == 1:
        raise ExecutionFailedError(targets.warning)
    if job.combined_end:
        outcomes = await _async_turn_off_each(hass, sequence, execution_context(job))
        errors = []
        for step, result in zip(job.sequence, outcomes, strict=True):
            if isinstance(result, Exception):
                errors.append(f"{step['action']}: {result}")
            elif isinstance(result, BaseException):
                raise result
        if targets.warning:
            errors.append(targets.warning)
        if errors:
            raise ExecutionFailedError(". ".join(errors))
        return None
    if job.linkage.get("phase") == "recovering":
        await async_run_recovery(hass, sequence, execution_context(job))
        return targets.warning
    script = Script(
        hass,
        sequence,
        f"Deferred action: {job.name}",
        DOMAIN,
        script_mode="parallel",
        max_runs=1,
        logger=_LOGGER,
    )
    missing = targets.missing.copy()
    reached: set[int] = set()

    @callback
    def available(event):
        state = event.data.get("new_state")
        if state is not None and state.state != STATE_UNAVAILABLE:
            missing.discard(state.entity_id)

    unsubscribe = (
        async_track_state_change_event(hass, list(missing), available) if missing else None
    )
    try:
        await async_run_script(
            hass,
            script,
            run_variables=_variables(job),
            context=execution_context(job),
            reached=reached if missing else None,
        )
    finally:
        if unsubscribe:
            unsubscribe()
    if missing:
        failed = set()
        for index, step in enumerate(job.sequence):
            action = step.get("action") or step.get("service") or step.get("service_template")
            if index in reached and isinstance(action, str) and known_entity_action(hass, action):
                failed.update(missing & inspect_targets(hass, [step]).missing)
        if failed:
            raise ExecutionFailedError(
                "Some actions ran. Check devices before retrying. Unavailable targets: "
                + ", ".join(sorted(failed))
            )
    return targets.warning

"""Home Assistant actions for Deferred Actions."""

from __future__ import annotations

import asyncio
import logging
import math
import re
from datetime import datetime
from functools import partial
from typing import Any

import voluptuous as vol
from homeassistant.core import Context, HomeAssistant, ServiceCall, SupportsResponse
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError

from .access import async_authorize, attribution
from .const import DOMAIN
from .models import DeferredActionsError, InvalidActionError, JobSelector
from .run_for import (
    RECOVERY_DISPATCH_SECONDS,
    async_confirm_off,
    build_sequences,
    panel_options,
    panel_plan,
    recovery_sequence,
    start_segments,
    validate_end_services,
)
from .targets import TARGET_KEYS, inspect_targets
from .tasks import async_wait_for_task, mark_execution

_LOGGER = logging.getLogger(__name__)

SERVICE_NAMES = (
    "create",
    "create_safe",
    "run_for",
    "get",
    "list",
    "update",
    "reschedule",
    "extend",
    "snooze",
    "cancel",
    "delete",
    "pause",
    "resume",
    "execute_now",
    "stop",
    "duplicate",
    "cancel_all",
    "delete_history",
    "cleanup_history",
)


def _finite_duration(value: Any) -> float:
    """Accept numeric input and template strings, never booleans or infinity."""
    if isinstance(value, bool):
        raise vol.Invalid("Expected a numeric duration")
    try:
        number = float(value)
    except (TypeError, ValueError, OverflowError) as err:
        raise vol.Invalid("Expected a numeric duration") from err
    if not math.isfinite(number):
        raise vol.Invalid("Expected a finite duration")
    return number


def _whole_number(value: Any) -> int:
    """A fractional or boolean revision must never match by truncation."""
    if isinstance(value, str) and re.fullmatch(r"[0-9]+", value.strip()):
        try:
            return int(value)
        except ValueError as err:
            raise vol.Invalid("Expected a whole number") from err
    if type(value) is int or (isinstance(value, float) and value.is_integer()):
        return int(value)
    raise vol.Invalid("Expected a whole number")


_NONNEGATIVE_NUMBER = vol.All(_finite_duration, vol.Range(min=0))
_SIGNED_NUMBER = _finite_duration
_DURATION_FIELDS = ("days", "hours", "minutes", "seconds", "milliseconds")


def _duration_schema(number_validator):
    mapping = vol.Schema(
        {vol.Optional(key): number_validator for key in _DURATION_FIELDS},
        extra=vol.PREVENT_EXTRA,
    )

    def parse(value):
        if isinstance(value, dict):
            return mapping(value)
        if isinstance(value, str):
            value = value.strip()
        if isinstance(value, (int, float)) or (
            isinstance(value, str) and re.fullmatch(r"-?[0-9]+(?:\.[0-9]+)?", value)
        ):
            return {"seconds": number_validator(value)}
        if not isinstance(value, str) or not (
            match := re.fullmatch(r"(-?)([0-9]{1,9}):([0-5][0-9])(?::([0-5][0-9]))?", value)
        ):
            raise vol.Invalid("Use seconds, H:MM, H:MM:SS or a duration mapping")
        sign, hours, minutes, seconds = match.groups()
        if sign and number_validator is not _SIGNED_NUMBER:
            raise vol.Invalid("A duration must not be negative")
        total = int(hours) * 3600 + int(minutes) * 60 + int(seconds or 0)
        return {"seconds": -total if sign else total}

    return parse


_DURATION_SCHEMA = _duration_schema(_NONNEGATIVE_NUMBER)
_SIGNED_DURATION_SCHEMA = _duration_schema(_SIGNED_NUMBER)
_TIMESTAMP = vol.Any(str, datetime)
_NULLABLE_TIMESTAMP = vol.Any(None, str, datetime)
_OVERDUE_POLICY = vol.In(("execute", "skip", "execute_within_grace"))
_CONFLICT_MODE = vol.In(("keep_all", "replace_same_key", "cancel_same_key", "reject_same_key"))
_NONEMPTY_STRING = vol.All(str, lambda value: value.strip(), vol.Length(min=1))
_SEQUENCE = vol.Any(list, vol.All(dict, lambda item: [item]))
_CONDITIONS = vol.Any(list, vol.All(vol.Any(dict, str), lambda item: [item]))


def _selector_fields(key="job_key"):
    return {
        vol.Exclusive("job_id", "selector"): _NONEMPTY_STRING,
        vol.Exclusive(key, "selector"): _NONEMPTY_STRING,
        vol.Optional("expected_revision"): vol.All(_whole_number, vol.Range(min=1)),
    }


_JOB_SELECTOR = vol.Schema(_selector_fields(), extra=vol.PREVENT_EXTRA)

_CREATE_FIELDS = {
    vol.Required("name"): _NONEMPTY_STRING,
    vol.Required("sequence"): _SEQUENCE,
    vol.Optional("execute_at"): _TIMESTAMP,
    vol.Optional("delay"): _DURATION_SCHEMA,
    vol.Optional("conditions"): _CONDITIONS,
    vol.Optional("condition_failure"): vol.In(("skip", "cancel", "fail")),
    vol.Optional("overdue_policy"): vol.Any(None, _OVERDUE_POLICY),
    vol.Optional("overdue_grace"): vol.Any(None, _DURATION_SCHEMA),
    vol.Optional("valid_until"): _NULLABLE_TIMESTAMP,
    vol.Optional("description"): vol.Any(None, str),
    vol.Optional("job_key"): vol.Any(None, _NONEMPTY_STRING),
    vol.Optional("tags"): [str],
    vol.Optional("source"): str,
    vol.Optional("target_entities"): [str],
    vol.Optional("conflict_mode"): _CONFLICT_MODE,
}

SERVICE_SCHEMAS = {
    "create": vol.Schema(_CREATE_FIELDS, extra=vol.PREVENT_EXTRA),
    "create_safe": vol.Schema(
        {
            vol.Required("name"): _NONEMPTY_STRING,
            vol.Exclusive("action", "safe_action"): str,
            vol.Exclusive("service", "safe_action"): str,
            vol.Required("target_entities"): vol.Any(str, [str]),
            vol.Optional("data"): dict,
            vol.Optional("execute_at"): _TIMESTAMP,
            vol.Optional("delay"): _DURATION_SCHEMA,
            vol.Optional("description"): vol.Any(None, str),
            vol.Optional("job_key"): vol.Any(None, _NONEMPTY_STRING),
            vol.Optional("tags"): [str],
            vol.Optional("conflict_mode"): _CONFLICT_MODE,
            vol.Optional("conditions"): _SEQUENCE,
            vol.Optional("condition_failure"): vol.In(("skip", "cancel", "fail")),
            vol.Optional("overdue_policy"): _OVERDUE_POLICY,
            vol.Optional("overdue_grace"): _DURATION_SCHEMA,
            vol.Optional("valid_until"): _TIMESTAMP,
        },
        extra=vol.PREVENT_EXTRA,
    ),
    "run_for": vol.Schema(
        {
            vol.Optional("name"): _NONEMPTY_STRING,
            vol.Required("duration"): _DURATION_SCHEMA,
            vol.Optional("start_action"): str,
            vol.Optional("panel_entities"): [str],
            vol.Optional("end_action"): str,
            vol.Optional("start_sequence"): _SEQUENCE,
            vol.Optional("end_sequence"): _SEQUENCE,
            vol.Optional("overdue_policy"): _OVERDUE_POLICY,
            vol.Optional("overdue_grace"): _DURATION_SCHEMA,
            vol.Optional("description"): vol.Any(None, str),
            vol.Optional("job_key"): vol.Any(None, _NONEMPTY_STRING),
            vol.Optional("tags"): [str],
            vol.Optional("conflict_mode"): _CONFLICT_MODE,
            **{vol.Optional(key): vol.Any(str, [str]) for key in TARGET_KEYS},
            vol.Optional("exclude"): dict,
            vol.Optional("target"): dict,
        },
        extra=vol.PREVENT_EXTRA,
    ),
    "get": vol.Schema(
        {
            vol.Optional("job_id"): _NONEMPTY_STRING,
            vol.Optional("job_key"): _NONEMPTY_STRING,
            vol.Optional("name"): str,
            vol.Optional("target_entity"): str,
            vol.Optional("most_recent_pending"): bool,
        },
        extra=vol.PREVENT_EXTRA,
    ),
    "list": vol.Schema(
        {
            vol.Optional("statuses"): [
                vol.In(
                    (
                        "pending",
                        "paused",
                        "executing",
                        "completed",
                        "cancelled",
                        "failed",
                        "missed",
                        "skipped",
                        "expired",
                    )
                )
            ],
            vol.Optional("pending_only"): bool,
            vol.Optional("due_before"): str,
            vol.Optional("due_after"): str,
            vol.Optional("name_query"): str,
            vol.Optional("job_key"): _NONEMPTY_STRING,
            vol.Optional("tag"): str,
            vol.Optional("source"): str,
            vol.Optional("target_entity"): str,
            vol.Optional("include_history"): bool,
            vol.Optional("limit"): vol.All(_whole_number, vol.Range(min=1, max=1000)),
            vol.Optional("descending"): bool,
        },
        extra=vol.PREVENT_EXTRA,
    ),
    "update": vol.Schema(
        {
            **_selector_fields("lookup_job_key"),
            vol.Optional("execute_at"): _TIMESTAMP,
            vol.Optional("delay"): _DURATION_SCHEMA,
            vol.Optional("name"): _NONEMPTY_STRING,
            vol.Optional("description"): vol.Any(None, str),
            vol.Optional("sequence"): _SEQUENCE,
            vol.Optional("job_key"): vol.Any(None, _NONEMPTY_STRING),
            vol.Optional("tags"): [str],
            vol.Optional("conditions"): vol.Any(None, _CONDITIONS),
            vol.Optional("condition_failure"): vol.In(("skip", "cancel", "fail")),
            vol.Optional("overdue_policy"): vol.Any(None, _OVERDUE_POLICY),
            vol.Optional("overdue_grace"): vol.Any(None, _DURATION_SCHEMA),
            vol.Optional("valid_until"): _NULLABLE_TIMESTAMP,
            vol.Optional("target_entities"): [str],
        },
        extra=vol.PREVENT_EXTRA,
    ),
    "reschedule": vol.Schema(
        {
            **_selector_fields(),
            vol.Optional("execute_at"): _TIMESTAMP,
            vol.Optional("delay"): _DURATION_SCHEMA,
        },
        extra=vol.PREVENT_EXTRA,
    ),
    "extend": vol.Schema(
        {**_selector_fields(), vol.Required("duration"): _SIGNED_DURATION_SCHEMA},
        extra=vol.PREVENT_EXTRA,
    ),
    "snooze": vol.Schema(
        {**_selector_fields(), vol.Required("duration"): _DURATION_SCHEMA},
        extra=vol.PREVENT_EXTRA,
    ),
    "cancel": _JOB_SELECTOR,
    "delete": _JOB_SELECTOR,
    "pause": _JOB_SELECTOR,
    "resume": vol.Schema(
        {
            **_selector_fields(),
            vol.Optional("execute_at"): _TIMESTAMP,
            vol.Optional("delay"): _DURATION_SCHEMA,
        },
        extra=vol.PREVENT_EXTRA,
    ),
    "execute_now": _JOB_SELECTOR,
    "stop": _JOB_SELECTOR,
    "duplicate": vol.Schema(
        {
            **_selector_fields(),
            vol.Optional("name"): str,
            vol.Optional("execute_at"): _TIMESTAMP,
            vol.Optional("delay"): _DURATION_SCHEMA,
        },
        extra=vol.PREVENT_EXTRA,
    ),
    "cancel_all": vol.Schema(
        {
            vol.Required("confirm_bulk"): bool,
            vol.Optional("statuses"): vol.All([vol.In(("pending", "paused"))], vol.Length(min=1)),
            vol.Optional("tag"): str,
            vol.Optional("job_key"): _NONEMPTY_STRING,
        },
        extra=vol.PREVENT_EXTRA,
    ),
    "delete_history": vol.Schema(
        {
            vol.Required("confirm_bulk"): bool,
            vol.Optional("statuses"): vol.All(
                [vol.In(("completed", "cancelled", "failed", "missed", "skipped", "expired"))],
                vol.Length(min=1),
            ),
            vol.Optional("before"): _NONEMPTY_STRING,
        },
        extra=vol.PREVENT_EXTRA,
    ),
    "cleanup_history": vol.Schema({}, extra=vol.PREVENT_EXTRA),
}


def _manager(hass: HomeAssistant):
    entries = hass.config_entries.async_entries(DOMAIN)
    for entry in entries:
        try:
            manager = entry.runtime_data.manager
        except (AttributeError, RuntimeError):
            continue
        if manager.available:
            return manager
    raise HomeAssistantError("Deferred Actions is not configured")


async def async_run_for(
    manager,
    data: dict[str, Any],
    *,
    attribution: dict[str, Any],
    context=None,
) -> dict[str, Any]:
    """Journal before starting and arm the full duration only after success."""
    from homeassistant.helpers.script import Script

    from .executor import (
        ScriptAborted,
        async_compile_sequence,
        async_run_recovery,
        async_run_script,
    )

    duration = data.get("duration")
    if not duration:
        raise ServiceValidationError("duration is required")
    preview = data if "panel_entities" in data else None
    if preview is not None:
        data = panel_plan(manager.hass, preview)
    start_sequence, end_sequence = build_sequences(manager.hass, data)
    start_runtime = await async_compile_sequence(manager.hass, start_sequence)
    start_targets = inspect_targets(manager.hass, start_sequence)
    if start_targets.warning and not start_targets.ready:
        raise InvalidActionError(start_targets.warning)
    prepared = await manager.async_prepare_create(
        name=data.get("name", "Run for timer"),
        description=data.get("description"),
        delay=duration,
        sequence=end_sequence,
        overdue_policy=data.get("overdue_policy"),
        overdue_grace=data.get("overdue_grace"),
        job_key=data.get("job_key"),
        tags=data.get("tags"),
        source=attribution.get("source", "service"),
        conflict_mode=data.get("conflict_mode"),
        attribution=attribution,
        linkage={
            "operation": "run_for",
            **({"combined": True} if preview is not None and len(end_sequence) > 1 else {}),
            "start_action": data.get("start_action"),
            "end_action": data.get("end_action"),
        },
    )

    async def start_and_arm() -> dict[str, Any]:
        mark_execution()
        recovery: list[dict] = []
        recovery_runtime = None
        checkpoint: tuple[list[dict], bool] | None = None
        incomplete = started = False
        variables = None

        async def finish_failure() -> None:
            compensated = not started
            flag_update = None
            if recovery_runtime:
                if checkpoint is not None and checkpoint != (recovery, incomplete):
                    # Remove undispatched targets before compensation. When
                    # only the warning flag changed, a busy queue can persist
                    # that correction alongside the protective turn-off.
                    defer_flag = checkpoint[0] == recovery and manager._lock.locked()
                    correction = manager.async_restrict_start_recovery(
                        prepared, recovery, incomplete=incomplete
                    )
                    if defer_flag:
                        flag_update = manager.hass.async_create_task(
                            correction, "Correct run_for recovery flag"
                        )
                    else:
                        await correction
                try:
                    async with asyncio.timeout(RECOVERY_DISPATCH_SECONDS):
                        await async_run_recovery(manager.hass, recovery_runtime, context)
                    compensated = not incomplete and await async_confirm_off(manager.hass, recovery)
                except (Exception, asyncio.CancelledError):
                    _LOGGER.exception("Failed to compensate run-for operation")
            try:
                if flag_update is not None:
                    await flag_update
            except asyncio.CancelledError:
                # Cancellation of the warning update alone must not replace
                # the original start error with a caller cancellation.
                if asyncio.current_task().cancelling():
                    raise
            finally:
                # The queued flag task can be cancelled before it takes the
                # lock. Always settle the intent after the turn-off attempt.
                await manager.async_fail_start(prepared, compensated=compensated)

        try:
            for segment in start_segments(start_sequence, end_sequence):
                steps = start_sequence[segment]
                planned, partial = recovery_sequence(manager.hass, steps, end_sequence, recovery)
                compiled = await async_compile_sequence(manager.hass, planned) if planned else None
                await manager.async_record_start(
                    prepared, planned, incomplete=incomplete or partial
                )
                checkpoint = (planned, incomplete or partial)
                # A save can yield to other automations. Only roll back earlier
                # dispatches if this step can no longer be started safely.
                if context is not None:
                    await async_authorize(manager.hass, context)
                validate_end_services(manager.hass, end_sequence)
                if preview is not None:
                    panel_plan(manager.hass, preview)
                if recovery_sequence(manager.hass, steps, end_sequence, recovery) != (
                    planned,
                    partial,
                ):
                    raise InvalidActionError(
                        "Target state changed while preparing run_for. Check the target and retry"
                    )
                start_script = Script(
                    manager.hass, start_runtime[segment], "Deferred Actions run-for start", DOMAIN
                )
                recovery, recovery_runtime = planned, compiled
                incomplete |= partial
                started = True
                result = await async_run_script(
                    manager.hass, start_script, context=context, run_variables=variables
                )
                if manager._handed_off:
                    # The replacement has already claimed the interrupted start.
                    raise asyncio.CancelledError
                if segment.stop < len(start_sequence) and result is not None:
                    variables = dict(result.variables)
            prepared.job.execute_at = manager._calculate_time(None, duration)
            return await manager.async_commit_create(prepared)
        except BaseException:
            if checkpoint is None or manager._handed_off:
                raise
            # A caller or unload can stop the start script. Once recovery
            # begins, finish it and settle its journal before propagating a
            # later cancellation, even if the caller is cancelled twice.
            await async_wait_for_task(
                manager.hass.async_create_task(finish_failure(), "Settle failed run_for start")
            )
            raise

    try:
        return await manager.async_run_owned(start_and_arm, "Deferred Actions run-for start")
    except ScriptAborted as err:
        raise InvalidActionError(str(err)) from err
    finally:
        if prepared.reservation_token is not None:
            await async_wait_for_task(
                manager.hass.async_create_task(
                    manager.async_abort_create(prepared), "Release run_for key"
                )
            )


async def async_dispatch(
    manager, operation: str, data: dict[str, Any], context: Context, *, panel: bool = False
):
    """Apply the same trusted context and operation semantics on both transports."""
    user = await async_authorize(manager.hass, context, allow_restricted=operation == "create_safe")
    if {"attribution", "actor", "linkage", "restricted_user"} & data.keys():
        raise ValueError("Attribution is assigned by Home Assistant")
    if panel:
        if operation == "run_for_options":
            return panel_options(manager.hass, data.get("target"))
        offset = data.pop("offset", 0) if operation == "list" else 0
        if type(offset) is not int or offset < 0:
            raise ValueError("Invalid snapshot offset")
        full_snapshot = operation == "list" and "limit" in data and data["limit"] is None
        if full_snapshot:
            del data["limit"]
        try:
            data = SERVICE_SCHEMAS[operation](data)
        except vol.Invalid as err:
            raise ValueError(str(err)) from err
        if full_snapshot:
            data["limit"] = None
        if offset:
            data["offset"] = offset
    origin = "frontend" if panel else "service"
    if operation == "create":
        label = data.pop("source", origin)
        return {
            "job": await manager.async_create(
                **data, source=origin if panel else label, attribution=attribution(context, origin)
            )
        }
    if operation == "create_safe":
        return {
            "job": await manager.async_create_safe(
                **data,
                attribution=attribution(context, "safe_service"),
                restricted_user=user if user and not user.is_admin else None,
            )
        }
    if operation == "run_for":
        return {
            "job": await async_run_for(
                manager,
                data,
                attribution=attribution(context, origin),
                context=context,
            )
        }
    if operation in {"get", "list"}:
        return await manager.async_read(operation, panel=panel, **data)
    if operation in {"cancel_all", "delete_history", "cleanup_history"}:
        return await getattr(manager, f"async_{operation}")(**data)
    if operation in {"update", "duplicate", "execute_now"}:
        data["actor"] = context
    if operation in SERVICE_NAMES:
        key_field = "lookup_job_key" if operation == "update" else "job_key"
        job_id = data.pop("job_id", None)
        key = data.pop(key_field, None)
        if bool(job_id) == bool(key):
            raise ValueError(f"Provide exactly one of job_id or {key_field}")
        data["job_id"] = JobSelector(job_id, key, data.pop("expected_revision", None))
        return {"job": await getattr(manager, f"async_{operation}")(**data)}
    raise ServiceValidationError(f"Unknown Deferred Actions operation: {operation}")


async def _async_handle_service(hass: HomeAssistant, call: ServiceCall):
    try:
        return await async_dispatch(_manager(hass), call.service, dict(call.data), call.context)
    except DeferredActionsError as err:
        raise ServiceValidationError(
            str(err), translation_domain=DOMAIN, translation_key=err.code
        ) from err
    except (KeyError, OverflowError, TypeError, ValueError) as err:
        raise ServiceValidationError(str(err)) from err


async def async_register_services(hass: HomeAssistant) -> None:
    """Register actions once for the singleton integration."""
    for name in SERVICE_NAMES:
        if not hass.services.has_service(DOMAIN, name):
            hass.services.async_register(
                DOMAIN,
                name,
                partial(_async_handle_service, hass),
                schema=SERVICE_SCHEMAS[name],
                supports_response=SupportsResponse.OPTIONAL,
            )


async def async_unregister_services(hass: HomeAssistant) -> None:
    for name in SERVICE_NAMES:
        if hass.services.has_service(DOMAIN, name):
            hass.services.async_remove(DOMAIN, name)

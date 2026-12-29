"""Home Assistant actions for Deferred Actions."""

from __future__ import annotations

import asyncio
import logging
from datetime import datetime
from functools import partial
from typing import Any

import voluptuous as vol
from homeassistant.core import Context, HomeAssistant, ServiceCall, SupportsResponse
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError

from .access import async_authorize, attribution
from .const import DOMAIN, INVERSE_ACTIONS
from .models import DeferredActionsError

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

_NONNEGATIVE_NUMBER = vol.All(vol.Coerce(float), vol.Range(min=0))
_SIGNED_NUMBER = vol.Coerce(float)
_DURATION_FIELDS = ("days", "hours", "minutes", "seconds", "milliseconds")


def _duration_schema(number_validator):
    return vol.Schema(
        {vol.Optional(key): number_validator for key in _DURATION_FIELDS},
        extra=vol.PREVENT_EXTRA,
    )


_DURATION_SCHEMA = _duration_schema(_NONNEGATIVE_NUMBER)
_SIGNED_DURATION_SCHEMA = _duration_schema(_SIGNED_NUMBER)
_TIMESTAMP = vol.Any(str, datetime)
_NULLABLE_TIMESTAMP = vol.Any(None, str, datetime)
_OVERDUE_POLICY = vol.In(("execute", "skip", "execute_within_grace"))
_CONFLICT_MODE = vol.In(("keep_all", "replace_same_key", "cancel_same_key", "reject_same_key"))
_NONEMPTY_STRING = vol.All(str, lambda value: value.strip(), vol.Length(min=1))
_JOB_ID_ONLY = vol.Schema({vol.Required("job_id"): str}, extra=vol.PREVENT_EXTRA)

_CREATE_FIELDS = {
    vol.Required("name"): _NONEMPTY_STRING,
    vol.Required("sequence"): list,
    vol.Optional("execute_at"): _TIMESTAMP,
    vol.Optional("delay"): _DURATION_SCHEMA,
    vol.Optional("conditions"): list,
    vol.Optional("condition_failure"): vol.In(("skip", "cancel", "fail")),
    vol.Optional("overdue_policy"): _OVERDUE_POLICY,
    vol.Optional("overdue_grace"): _DURATION_SCHEMA,
    vol.Optional("valid_until"): _TIMESTAMP,
    vol.Optional("description"): vol.Any(None, str),
    vol.Optional("job_key"): vol.Any(None, str),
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
            vol.Optional("job_key"): vol.Any(None, str),
            vol.Optional("tags"): [str],
            vol.Optional("conflict_mode"): _CONFLICT_MODE,
            vol.Optional("conditions"): list,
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
            vol.Optional("end_action"): str,
            vol.Optional("start_sequence"): list,
            vol.Optional("end_sequence"): list,
            vol.Optional("description"): vol.Any(None, str),
            vol.Optional("job_key"): vol.Any(None, str),
            vol.Optional("tags"): [str],
            vol.Optional("conflict_mode"): _CONFLICT_MODE,
            vol.Optional("entity_id"): vol.Any(str, [str]),
            vol.Optional("target"): dict,
        },
        extra=vol.PREVENT_EXTRA,
    ),
    "get": vol.Schema(
        {
            vol.Optional("job_id"): str,
            vol.Optional("job_key"): str,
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
            vol.Optional("job_key"): str,
            vol.Optional("tag"): str,
            vol.Optional("source"): str,
            vol.Optional("target_entity"): str,
            vol.Optional("include_history"): bool,
            vol.Optional("limit"): vol.All(vol.Coerce(int), vol.Range(min=1, max=1000)),
            vol.Optional("descending"): bool,
        },
        extra=vol.PREVENT_EXTRA,
    ),
    "update": vol.Schema(
        {
            vol.Required("job_id"): str,
            vol.Optional("expected_revision"): vol.All(vol.Coerce(int), vol.Range(min=1)),
            vol.Optional("name"): _NONEMPTY_STRING,
            vol.Optional("description"): vol.Any(None, str),
            vol.Optional("sequence"): list,
            vol.Optional("job_key"): vol.Any(None, str),
            vol.Optional("tags"): [str],
            vol.Optional("conditions"): vol.Any(None, list),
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
            vol.Required("job_id"): str,
            vol.Optional("execute_at"): _TIMESTAMP,
            vol.Optional("delay"): _DURATION_SCHEMA,
        },
        extra=vol.PREVENT_EXTRA,
    ),
    "extend": vol.Schema(
        {vol.Required("job_id"): str, vol.Required("duration"): _SIGNED_DURATION_SCHEMA},
        extra=vol.PREVENT_EXTRA,
    ),
    "snooze": vol.Schema(
        {vol.Required("job_id"): str, vol.Required("duration"): _DURATION_SCHEMA},
        extra=vol.PREVENT_EXTRA,
    ),
    "cancel": _JOB_ID_ONLY,
    "delete": _JOB_ID_ONLY,
    "pause": _JOB_ID_ONLY,
    "resume": vol.Schema(
        {
            vol.Required("job_id"): str,
            vol.Optional("execute_at"): _TIMESTAMP,
            vol.Optional("delay"): _DURATION_SCHEMA,
        },
        extra=vol.PREVENT_EXTRA,
    ),
    "execute_now": _JOB_ID_ONLY,
    "stop": _JOB_ID_ONLY,
    "duplicate": vol.Schema(
        {
            vol.Required("job_id"): str,
            vol.Optional("name"): str,
            vol.Optional("execute_at"): _TIMESTAMP,
            vol.Optional("delay"): _DURATION_SCHEMA,
        },
        extra=vol.PREVENT_EXTRA,
    ),
    "cancel_all": vol.Schema(
        {
            vol.Required("confirm_bulk"): bool,
            vol.Optional("statuses"): [vol.In(("pending", "paused"))],
            vol.Optional("tag"): str,
            vol.Optional("job_key"): str,
        },
        extra=vol.PREVENT_EXTRA,
    ),
    "delete_history": vol.Schema(
        {
            vol.Required("confirm_bulk"): bool,
            vol.Optional("statuses"): [
                vol.In(("completed", "cancelled", "failed", "missed", "skipped", "expired"))
            ],
            vol.Optional("before"): str,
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
    """Run the start sequence and durably schedule its eventual end sequence.

    Cancellation during the start is compensated because partial side effects may
    already exist. Ordinary start-sequence errors are surfaced without running an
    arbitrary end sequence. Once the start completes, any failure to commit the end
    job is compensated immediately.
    """
    from homeassistant.helpers.script import Script

    from .executor import async_compile_sequence

    duration = data.get("duration")
    if not duration:
        raise ServiceValidationError("duration is required")
    entities = data.get("entity_id") or data.get("target", {}).get("entity_id") or []
    if isinstance(entities, str):
        entities = [entities]
    start_sequence = data.get("start_sequence")
    end_sequence = data.get("end_sequence")
    start_action = data.get("start_action")
    end_action = data.get("end_action")
    if not start_sequence:
        if not start_action or not entities:
            raise ServiceValidationError(
                "Provide start_sequence or an entity target and start_action"
            )
        start_sequence = [{"action": start_action, "target": {"entity_id": entities}}]
    if not end_sequence:
        end_action = end_action or INVERSE_ACTIONS.get(start_action)
        if not end_action:
            raise ServiceValidationError("An explicit end action or end sequence is required")
        end_sequence = [{"action": end_action, "target": {"entity_id": entities}}]
    start_runtime = await async_compile_sequence(manager.hass, start_sequence)
    end_runtime = await async_compile_sequence(manager.hass, end_sequence)
    prepared = await manager.async_prepare_create(
        name=data.get("name", "Run for timer"),
        description=data.get("description"),
        delay=duration,
        sequence=end_sequence,
        job_key=data.get("job_key"),
        tags=data.get("tags"),
        source=attribution.get("source", "service"),
        target_entities=entities,
        conflict_mode=data.get("conflict_mode"),
        attribution=attribution,
        linkage={"operation": "run_for", "start_action": start_action, "end_action": end_action},
    )
    start_script = Script(manager.hass, start_runtime, "Deferred Actions run-for start", DOMAIN)
    end_script = Script(manager.hass, end_runtime, "Deferred Actions run-for compensation", DOMAIN)

    async def _compensate() -> None:
        try:
            await end_script.async_run(context=context)
        except BaseException:
            _LOGGER.exception("Failed to compensate run-for operation")

    try:
        await manager.async_run_owned(
            lambda: start_script.async_run(context=context),
            "Deferred Actions run-for start",
        )
    except asyncio.CancelledError:
        await manager.async_abort_create(prepared)
        await _compensate()
        raise
    except BaseException:
        await manager.async_abort_create(prepared)
        raise

    prepared.job.execute_at = manager._calculate_time(None, duration)
    try:
        return await manager.async_commit_create(prepared)
    except BaseException:
        await manager.async_abort_create(prepared)
        await _compensate()
        raise


async def async_dispatch(
    manager, operation: str, data: dict[str, Any], context: Context, *, panel: bool = False
):
    """Apply the same trusted context and operation semantics on both transports."""
    user = await async_authorize(manager.hass, context, allow_restricted=operation == "create_safe")
    if {"attribution", "actor", "linkage", "restricted_user"} & data.keys():
        raise ValueError("Attribution is assigned by Home Assistant")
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
    if operation == "get":
        return {"job": manager.async_get(**data)}
    if operation == "list":
        return manager.async_list(**data)
    if operation in {"cancel_all", "delete_history", "cleanup_history"}:
        return await getattr(manager, f"async_{operation}")(**data)
    if operation in {"update", "duplicate", "execute_now"}:
        data["actor"] = context
    if operation in SERVICE_NAMES:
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
        hass.services.async_remove(DOMAIN, name)

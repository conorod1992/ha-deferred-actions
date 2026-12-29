"""Authorization and attribution shared by service, panel and scheduled calls."""

from __future__ import annotations

from typing import Any

from homeassistant.auth.models import User
from homeassistant.auth.permissions.const import POLICY_CONTROL, POLICY_READ
from homeassistant.core import Context, HomeAssistant, valid_entity_id
from homeassistant.exceptions import Unauthorized

from .const import CONF_SAFE_ALLOWED_DOMAINS, CONF_SAFE_BLOCKED_ACTIONS, CONFLICT_KEEP_ALL
from .models import DeferredJob, UnsafeActionError


def attribution(context: Context, source: str) -> dict[str, Any]:
    """Record the authenticated creator independently from client labels."""
    return {
        "source": source,
        "created_by_user_id": context.user_id,
        "created_by_context_id": context.id,
        "parent_context_id": context.parent_id,
    }


async def async_authorize(
    hass: HomeAssistant, context: Context, *, allow_restricted: bool = False
) -> User | None:
    """HA's own automations can have no user. Never treat a missing account as HA."""
    if context.user_id is None:
        return None
    user = await hass.auth.async_get_user(context.user_id)
    if user is None or not user.is_active or not (allow_restricted or user.is_admin):
        raise Unauthorized(context=context)
    return user


def check_safe_permissions(user: User, targets: list[str], conditions: list[dict]) -> None:
    """Require control of every target and read access to condition inputs."""
    for target in targets:
        if not user.permissions.check_entity(target, POLICY_CONTROL):
            raise Unauthorized(user_id=user.id, entity_id=target)
    for condition in conditions:
        reference = condition.get("entity_id")
        inputs = [reference] if isinstance(reference, str) else list(reference)
        # Numeric thresholds and state comparisons may reference another helper.
        for key in ("above", "below", "state"):
            value = condition.get(key)
            for item in value if isinstance(value, list) else [value]:
                if isinstance(item, str) and valid_entity_id(item):
                    inputs.append(item)
        for entity in inputs:
            if not user.permissions.check_entity(entity, POLICY_READ):
                raise Unauthorized(user_id=user.id, entity_id=entity)


def restrict_conflict_mode(data: dict[str, Any]) -> None:
    """A limited caller must never inherit an aggressive global conflict mode."""
    if data.setdefault("conflict_mode", CONFLICT_KEEP_ALL) != CONFLICT_KEEP_ALL:
        raise UnsafeActionError("Restricted callers cannot manage existing job keys")


def execution_context(job: DeferredJob) -> Context:
    actor = job.attribution
    return Context(
        user_id=actor.get("execution_user_id", actor.get("created_by_user_id")),
        parent_id=actor.get("execution_context_id", actor.get("created_by_context_id")),
    )


async def async_check_execution(hass: HomeAssistant, job: DeferredJob, options: dict) -> None:
    """Recheck the effective principal before evaluating any template or action."""
    limited = job.attribution.get("restricted") is True
    user = await async_authorize(hass, execution_context(job), allow_restricted=limited)
    if limited:
        if user is None:
            raise Unauthorized
        action = job.sequence[0]["action"]
        if (
            action.partition(".")[0] not in options[CONF_SAFE_ALLOWED_DOMAINS]
            or action in options[CONF_SAFE_BLOCKED_ACTIONS]
        ):
            raise UnsafeActionError("This restricted action is no longer enabled")
        check_safe_permissions(user, job.target_entities, job.conditions)


def needs_review(job: DeferredJob) -> bool:
    """Legacy panel jobs lack an authenticated creator until explicitly adopted."""
    return (
        job.source == "frontend"
        and "created_by_user_id" not in job.attribution
        and "execution_user_id" not in job.attribution
    )

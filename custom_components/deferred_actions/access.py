"""Authorization and attribution shared by service, panel and scheduled calls."""

from __future__ import annotations

from typing import Any

from homeassistant.auth.models import User
from homeassistant.auth.permissions.const import POLICY_CONTROL, POLICY_READ
from homeassistant.core import Context, HomeAssistant, valid_entity_id
from homeassistant.exceptions import Unauthorized
from homeassistant.helpers.template import is_template_string

from .const import (
    CONF_SAFE_ALLOWED_DOMAINS,
    CONF_SAFE_BLOCKED_ACTIONS,
    CONFLICT_KEEP_ALL,
    SAFE_ACTIONS,
    SAFE_DATA_KEYS,
)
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


def _contains_template(value: Any) -> bool:
    if isinstance(value, str):
        return is_template_string(value)
    if isinstance(value, dict):
        return any(
            _contains_template(key) or _contains_template(item) for key, item in value.items()
        )
    if isinstance(value, list):
        return any(_contains_template(item) for item in value)
    return False


def validate_safe_config(
    requested: str | None,
    entities: list[str],
    service_data: dict,
    conditions: list[dict],
    options: dict,
) -> None:
    """Apply the same allowlist at ingress and before any stored restricted job runs."""
    if not isinstance(requested, str) or requested.count(".") != 1:
        raise UnsafeActionError("action must be a literal domain.action name")
    if _contains_template(requested):
        raise UnsafeActionError("templates are not allowed by create_safe")
    domain, operation = requested.split(".", 1)
    allowed_domains = set(options[CONF_SAFE_ALLOWED_DOMAINS])
    blocked_actions = set(options[CONF_SAFE_BLOCKED_ACTIONS])
    if requested in blocked_actions:
        raise UnsafeActionError(f"{requested} is explicitly blocked")
    if domain not in allowed_domains:
        raise UnsafeActionError(f"domain {domain} is not enabled for safe scheduling")
    if operation not in SAFE_ACTIONS.get(domain, set()):
        raise UnsafeActionError(f"{requested} is not in the conservative safe action set")
    if (
        not isinstance(entities, list)
        or not entities
        or any(
            not isinstance(entity, str)
            or _contains_template(entity)
            or entity.strip() != entity
            or not valid_entity_id(entity)
            or entity.split(".", 1)[0] != domain
            for entity in entities
        )
    ):
        raise UnsafeActionError("target_entities must be literal entity IDs in the action domain")
    if not isinstance(service_data, dict):
        raise UnsafeActionError("Safe action data must be a mapping")
    unsupported = set(service_data) - SAFE_DATA_KEYS
    if unsupported:
        raise UnsafeActionError(
            f"service data keys are not allowed: {', '.join(sorted(unsupported))}"
        )
    if _contains_template(service_data):
        raise UnsafeActionError("templates are not allowed by create_safe")
    for item in conditions or []:
        if not isinstance(item, dict) or item.get("condition") not in {
            "state",
            "numeric_state",
        }:
            raise UnsafeActionError(
                "create_safe only accepts simple state or numeric_state conditions"
            )
        allowed_condition_keys = (
            {"condition", "entity_id", "state", "attribute"}
            if item.get("condition") == "state"
            else {"condition", "entity_id", "above", "below", "attribute"}
        )
        if set(item) - allowed_condition_keys:
            raise UnsafeActionError("safe condition contains unsupported fields")
        condition_entities = item.get("entity_id")
        condition_entities = (
            [condition_entities] if isinstance(condition_entities, str) else condition_entities
        )
        if (
            _contains_template(item)
            or not isinstance(condition_entities, list)
            or not condition_entities
            or any(
                not isinstance(entity, str)
                or entity.strip() != entity
                or not valid_entity_id(entity)
                for entity in condition_entities
            )
        ):
            raise UnsafeActionError("safe conditions require literal entity IDs and no templates")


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
                if isinstance(item, str) and valid_entity_id(item.lower()):
                    inputs.append(item.lower())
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
        if len(job.sequence) != 1 or set(job.sequence[0]) != {"action", "target", "data"}:
            raise UnsafeActionError("Expected one restricted action")
        step = job.sequence[0]
        target = step["target"]
        if not isinstance(target, dict) or set(target) != {"entity_id"}:
            raise UnsafeActionError("Expected only literal entity targets")
        entities = target["entity_id"]
        validate_safe_config(step["action"], entities, step["data"], job.conditions, options)
        # Check the literal dispatch targets, independent of the queue's search indexes.
        check_safe_permissions(user, entities, job.conditions)


def needs_review(job: DeferredJob) -> bool:
    """Legacy panel jobs lack an authenticated creator until explicitly adopted."""
    return (
        job.source == "frontend"
        and "created_by_user_id" not in job.attribution
        and "execution_user_id" not in job.attribution
    )

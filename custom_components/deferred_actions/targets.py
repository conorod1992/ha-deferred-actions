"""Resolve only static, directly addressed service targets with HA's registry rules."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from homeassistant.const import STATE_UNAVAILABLE, Platform
from homeassistant.core import HomeAssistant, ServiceCall, valid_entity_id
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.entity_component import DATA_INSTANCES
from homeassistant.helpers.template import is_template_string

try:
    from homeassistant.helpers.target import (
        SelectedEntities,
        async_extract_referenced_entity_ids,
    )
except ImportError:  # Older HA keeps target selection in helpers.service.
    from homeassistant.helpers.service import SelectedEntities, async_extract_referenced_entity_ids

    TargetSelection = None
else:
    try:
        from homeassistant.helpers.target import TargetSelection
    except ImportError:  # HA 2025.12 used the original selector class name.
        from homeassistant.helpers.target import TargetSelectorData as TargetSelection


_ENTITY_DOMAINS = frozenset(Platform) | {"homeassistant", "input_boolean"}


def static_enabled(step: dict) -> bool | None:
    """Match HA's literal enabled values without rendering templates early."""
    value = step.get("enabled", True)
    if isinstance(value, bool):
        return value
    try:
        return cv.boolean(value)
    except Exception:
        # The HA action schema also accepts templates. Its boolean validator
        # can raise either voluptuous.Invalid or probatio.Invalid across HA
        # versions. Leave any non-literal value for HA to validate and render.
        return None


def uses_entity_targets(hass: HomeAssistant, action: str) -> bool:
    """Recognize helper domains in addition to HA platforms and paired operations."""
    domain = action.partition(".")[0].lower()
    return domain in _ENTITY_DOMAINS or domain in hass.data.get(DATA_INSTANCES, {})


def _select(hass: HomeAssistant, action: str, target: dict[str, Any]) -> SelectedEntities | None:
    domain, _, service = action.lower().partition(".")
    selection = dict(target)
    if "entity_id" in selection:
        # HA permits registry IDs in script targets. Resolve them at dispatch
        # for ordinary jobs and once at creation for both halves of run_for.
        raw = selection["entity_id"]
        items = [raw] if isinstance(raw, str) else raw
        if not isinstance(items, list) or not items:
            return None
        entities = []
        for item in items:
            if not isinstance(item, str):
                return None
            for part in item.split(","):
                entity = part.strip().lower()
                if not valid_entity_id(entity):
                    entity = er.async_resolve_entity_id(er.async_get(hass), entity)
                    if entity is None:
                        return None
                entities.append(entity)
        selection["entity_id"] = entities
    if TargetSelection is not None:
        selector = TargetSelection(selection)
    else:
        kwargs = {"hass": hass} if "hass" in ServiceCall.__slots__ else {}
        selector = ServiceCall(domain=domain, service=service, data=selection, **kwargs)
    return async_extract_referenced_entity_ids(hass, selector, expand_group=False)


def _entities(action: str, selected: SelectedEntities) -> set[str]:
    domain = action.partition(".")[0].lower()
    return selected.referenced | {
        entity
        for entity in selected.indirectly_referenced
        if domain == "homeassistant" or entity.startswith(f"{domain}.")
    }


def _missing_selection(selected: SelectedEntities) -> bool:
    return any(
        (
            selected.missing_devices,
            selected.missing_areas,
            selected.missing_floors,
            selected.missing_labels,
        )
    )


def resolve_targets(hass: HomeAssistant, action: str, target: dict[str, Any]) -> set[str]:
    """Freeze a run_for target only when every selector is accounted for."""
    selection = _select(hass, action, target)
    return (
        set()
        if selection is None or _missing_selection(selection)
        else _entities(action, selection)
    )


@dataclass
class TargetStatus:
    """No assumptions about templates or branches that may never run."""

    ready: set[str] = field(default_factory=set)
    missing: set[str] = field(default_factory=set)
    unresolved: bool = False

    @property
    def warning(self) -> str | None:
        parts = sorted(self.missing)
        if self.unresolved:
            parts.append("unresolved selection or no matching entities in selected device or area")
        return ("Unavailable targets: " + ", ".join(parts))[:500] if parts else None


def inspect_targets(hass: HomeAssistant, sequence: list[dict]) -> TargetStatus:
    """Inspect unconditional service steps only, ignoring metadata and conditions."""
    status = TargetStatus()
    for step in sequence:
        action = step.get("action") or step.get("service")
        if not isinstance(action, str) or static_enabled(step) is not True:
            continue
        target = step.get("target")
        if not target:
            data = step.get("data")
            legacy = step.get("entity_id") or (
                data.get("entity_id")
                if uses_entity_targets(hass, action) and isinstance(data, dict)
                else None
            )
            target = {"entity_id": legacy} if legacy else {}
        if (
            not isinstance(target, dict)
            or not target
            or is_template_string(action)
            or is_template_string(str(target))
        ):
            continue
        if not any(
            target.get(key) for key in ("entity_id", "area_id", "device_id", "floor_id", "label_id")
        ):
            continue
        if target.get("entity_id") in ("all", "none"):
            continue
        selected = _select(hass, action, target)
        if selected is None:
            status.unresolved = True
            continue
        entities = _entities(action, selected)
        # Integrations can address a device directly without providing a
        # corresponding entity. Only rely on HA's registry for those targets.
        direct: set[str] = set()
        if not uses_entity_targets(hass, action):
            direct.update(selected.referenced_devices - selected.missing_devices)
            direct.update(selected.referenced_areas - selected.missing_areas)
            status.ready.update(direct)
        if (not entities and not direct) or _missing_selection(selected):
            status.unresolved = True
        for entity in entities:
            state = hass.states.get(entity)
            if state is None or state.state == STATE_UNAVAILABLE:
                status.missing.add(entity)
            else:
                status.ready.add(entity)
    return status

"""Resolve only static, directly addressed service targets with HA's registry rules."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from homeassistant.const import STATE_UNAVAILABLE
from homeassistant.core import HomeAssistant, ServiceCall

from .models import literal_entities

try:
    from homeassistant.helpers.target import TargetSelection, async_extract_referenced_entity_ids
except ImportError:  # Older HA keeps target selection in helpers.service.
    from homeassistant.helpers.service import async_extract_referenced_entity_ids

    TargetSelection = None


def resolve_targets(hass: HomeAssistant, action: str, target: dict[str, Any]) -> set[str]:
    """Resolve explicit IDs plus matching entities in selected devices and areas."""
    domain, _, service = action.partition(".")
    selection = dict(target)
    if "entity_id" in selection:
        selection["entity_id"] = literal_entities(selection["entity_id"])
    if TargetSelection is not None:
        selector = TargetSelection(selection)
    else:
        kwargs = {"hass": hass} if "hass" in ServiceCall.__slots__ else {}
        selector = ServiceCall(domain=domain, service=service, data=selection, **kwargs)
    selected = async_extract_referenced_entity_ids(hass, selector, expand_group=False)
    return selected.referenced | {
        entity
        for entity in selected.indirectly_referenced
        if domain == "homeassistant" or entity.startswith(f"{domain}.")
    }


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
            parts.append("no matching entities in selected device or area")
        return ("Unavailable targets: " + ", ".join(parts))[:500] if parts else None


def inspect_targets(hass: HomeAssistant, sequence: list[dict]) -> TargetStatus:
    """Inspect unconditional service steps only, ignoring metadata and conditions."""
    status = TargetStatus()
    for step in sequence:
        action = step.get("action") or step.get("service")
        if not isinstance(action, str) or step.get("enabled", True) is not True:
            continue
        target = step.get("target")
        if not target:
            data = step.get("data")
            legacy = step.get("entity_id") or (
                data.get("entity_id") if isinstance(data, dict) else None
            )
            target = {"entity_id": legacy} if legacy else {}
        if (
            not isinstance(target, dict)
            or not target
            or any(marker in str(value) for marker in ("{{", "{%") for value in (action, target))
        ):
            continue
        if not any(
            target.get(key) for key in ("entity_id", "area_id", "device_id", "floor_id", "label_id")
        ):
            continue
        if target.get("entity_id") in ("all", "none"):
            continue
        entities = resolve_targets(hass, action, target)
        if not entities:
            status.unresolved = True
        for entity in entities:
            state = hass.states.get(entity)
            if state is None or state.state == STATE_UNAVAILABLE:
                status.missing.add(entity)
            else:
                status.ready.add(entity)
    return status

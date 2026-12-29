"""Plan paired operations and isolate automatic recovery from arbitrary scripts."""

from __future__ import annotations

from copy import deepcopy
from typing import Any

from homeassistant.core import HomeAssistant

from .const import INVERSE_ACTIONS
from .models import InvalidActionError, normalize_entity_ids
from .targets import resolve_targets

TARGET_KEYS = ("entity_id", "device_id", "area_id", "floor_id", "label_id")
_PAIRED = set(INVERSE_ACTIONS) | set(INVERSE_ACTIONS.values())


def _action(step: dict) -> str | None:
    return step.get("action") or step.get("service")


def _freeze(hass: HomeAssistant, sequence: list[dict]) -> list[dict]:
    """Freeze selected service targets. Never expand an empty selector into all."""
    steps = deepcopy(sequence)
    for step in steps:
        if not isinstance(step, dict):
            raise InvalidActionError("Each step must be an action object")
        action = _action(step)
        if not isinstance(action, str):
            continue
        target = step.get("target")
        data = step.get("data")
        if target is not None and (
            "entity_id" in step or (isinstance(data, dict) and "entity_id" in data)
        ):
            raise InvalidActionError("Specify run_for targets only once")
        if target is None:
            supplied = step.get("entity_id") or (
                data.get("entity_id") if isinstance(data, dict) else None
            )
            if supplied:
                target = {"entity_id": supplied}
                step.pop("entity_id", None)
                if isinstance(data, dict):
                    data.pop("entity_id", None)
            elif action in _PAIRED:
                raise InvalidActionError("A paired device action needs an explicit target")
            else:
                continue
        if not isinstance(target, dict) or not target or set(target) - set(TARGET_KEYS):
            raise InvalidActionError("Choose a specific run_for target")
        for key, value in target.items():
            items = [value] if isinstance(value, str) else value
            if (
                not isinstance(items, list)
                or not items
                or any(
                    not isinstance(item, str)
                    or not item.strip()
                    or item.strip().lower() in ("all", "none")
                    or "{{" in item
                    or "{%" in item
                    for item in items
                )
            ):
                raise InvalidActionError("run_for requires literal, non-empty targets")
            if key == "entity_id":
                target[key] = normalize_entity_ids(items)
        entities = sorted(resolve_targets(hass, action, target))
        if not entities or (
            action in _PAIRED
            and any(not e.startswith(action.split(".")[0] + ".") for e in entities)
        ):
            raise InvalidActionError(f"No matching entities or incompatible targets for {action}")
        step["target"] = {"entity_id": entities}
    return steps


def build_sequences(hass: HomeAssistant, data: dict[str, Any]) -> tuple[list[dict], list[dict]]:
    """Accept both HA's flattened target arguments and nested service data."""
    flat = {key: data[key] for key in TARGET_KEYS if key in data}
    if flat and "target" in data:
        raise InvalidActionError("Provide either target or top-level selectors")
    target = data.get("target", flat)
    start, end = data.get("start_sequence"), data.get("end_sequence")
    start_action = data.get("start_action")
    end_action = data.get("end_action") or INVERSE_ACTIONS.get(start_action)
    if start is None:
        if not start_action or not target:
            raise InvalidActionError("Provide start_sequence or a target and start_action")
        start = [{"action": start_action, "target": target}]
    if end is None:
        if not end_action or not target:
            raise InvalidActionError("Provide end_sequence or a target and a matching end action")
        end = [{"action": end_action, "target": target}]
    if not start or not end:
        raise InvalidActionError("Both run_for sequences must be non-empty")
    start_steps, end_steps = _freeze(hass, start), _freeze(hass, end)
    if (
        len(end_steps) == 1
        and _action(end_steps[0]) in INVERSE_ACTIONS.values()
        and end_steps[0].get("enabled", True) is not True
    ):
        raise InvalidActionError("The paired end action must be enabled")
    return start_steps, end_steps


def recovery_sequence(hass: HomeAssistant, start: list[dict], end: list[dict]) -> list[dict]:
    """Only turn off devices known to be off before a matching turn-on pair."""
    first = start[0]
    begin = _action(first)
    finish = _action(end[0])
    if (
        len(end) != 1
        or not begin
        or not begin.endswith(".turn_on")
        or INVERSE_ACTIONS.get(begin) != finish
        or not finish
        or first.get("enabled", True) is not True
        or end[0].get("enabled", True) is not True
    ):
        return []
    started = set(first.get("target", {}).get("entity_id", []))
    ended = set(end[0].get("target", {}).get("entity_id", []))
    off = sorted(entity for entity in started & ended if hass.states.is_state(entity, "off"))
    return [{"action": finish, "target": {"entity_id": off}}] if off else []

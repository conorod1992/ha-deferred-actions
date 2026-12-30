"""Plan paired operations and isolate automatic recovery from arbitrary scripts."""

from __future__ import annotations

import asyncio
from copy import deepcopy
from itertools import pairwise
from typing import Any

from homeassistant.components.climate import ClimateEntityFeature
from homeassistant.components.cover import CoverEntityFeature
from homeassistant.components.fan import FanEntityFeature
from homeassistant.components.media_player import MediaPlayerEntityFeature
from homeassistant.components.siren import SirenEntityFeature
from homeassistant.components.vacuum import VacuumEntityFeature
from homeassistant.components.valve import ValveEntityFeature
from homeassistant.components.water_heater import WaterHeaterEntityFeature
from homeassistant.const import ATTR_SUPPORTED_FEATURES
from homeassistant.core import HomeAssistant, SupportsResponse, callback
from homeassistant.exceptions import TemplateError
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import async_track_state_change_event
from homeassistant.helpers.template import Template, is_template_string

from .const import INVERSE_ACTIONS
from .models import InvalidActionError, paired_end_targets
from .targets import (
    TARGET_FIELDS,
    TARGET_KEYS,
    resolve_targets,
    static_enabled,
    uses_entity_targets,
)

_PAIRED = set(INVERSE_ACTIONS) | set(INVERSE_ACTIONS.values())
RECOVERY_DISPATCH_SECONDS = 10
OFF_CONFIRMATION_SECONDS = 5

# These are suggestions for the panel's two parameter-free actions. They
# never authorize an additional automatic recovery action.
_EXPLICIT_PAIRS = {
    "climate.turn_on": "climate.turn_off",
    "water_heater.turn_on": "water_heater.turn_off",
    "valve.open_valve": "valve.close_valve",
    "siren.turn_on": "siren.turn_off",
    "vacuum.start": "vacuum.stop",
}
_PANEL_PAIRS = {
    **INVERSE_ACTIONS,
    **_EXPLICIT_PAIRS,
    "cover.open_cover": "cover.close_cover",
    "lock.unlock": "lock.lock",
    "humidifier.turn_on": "humidifier.turn_off",
}
_PAIR_FEATURES = {
    "climate": ClimateEntityFeature.TURN_ON | ClimateEntityFeature.TURN_OFF,
    "water_heater": WaterHeaterEntityFeature.ON_OFF,
    "valve": ValveEntityFeature.OPEN | ValveEntityFeature.CLOSE,
    "siren": SirenEntityFeature.TURN_ON | SirenEntityFeature.TURN_OFF,
    "vacuum": VacuumEntityFeature.START | VacuumEntityFeature.STOP,
    "cover": CoverEntityFeature.OPEN | CoverEntityFeature.CLOSE,
    "media_player": MediaPlayerEntityFeature.PLAY | MediaPlayerEntityFeature.PAUSE,
}


def _action(step: dict) -> str | None:
    return step.get("action") or step.get("service")


def _selectors(raw: Any) -> dict[str, Any]:
    """Drop empty picker fields, preserving only explicit literal selectors."""
    if not isinstance(raw, dict) or set(raw) - set(TARGET_KEYS):
        raise InvalidActionError("Choose a specific run_for target")
    selectors = {key: value for key, value in raw.items() if value != []}
    for value in selectors.values():
        items = [value] if isinstance(value, str) else value
        if (
            not isinstance(items, list)
            or not items
            or any(
                not isinstance(item, str)
                or not item.strip()
                or item.strip().lower() in ("all", "none")
                or is_template_string(item)
                for item in items
            )
        ):
            raise InvalidActionError("run_for requires literal, non-empty targets")
    return selectors


def normalize_target(raw: Any) -> dict[str, Any]:
    """An exclusion can narrow a selection, never supply the selection itself."""
    if not isinstance(raw, dict):
        raise InvalidActionError("Choose a specific run_for target")
    target = _selectors({key: value for key, value in raw.items() if key != "exclude"})
    if not target:
        raise InvalidActionError("Choose a specific run_for target")
    if excluded := _selectors(raw.get("exclude", {})):
        target["exclude"] = excluded
    return target


def _supports_pair(hass: HomeAssistant, entity: str, required: int) -> bool:
    state = hass.states.get(entity)
    if state is None:
        return False
    flags = state.attributes.get(ATTR_SUPPORTED_FEATURES, 0)
    return not required or (
        type(flags) is not bool
        and isinstance(flags, int)
        and flags >= 0
        and flags & required == required
    )


_BINARY = ("light", "switch", "fan", "input_boolean")


def _combined_option(hass: HomeAssistant, target: dict) -> dict | None:
    """Resolve each domain with HA's exclusion rules. Never drop a direct target."""
    selected = set()
    domains = 0
    for domain in _BINARY:
        entities = resolve_targets(hass, f"{domain}.turn_on", target)
        if any(entity.partition(".")[0] not in _BINARY for entity in entities):
            return None
        members = {entity for entity in entities if entity.startswith(f"{domain}.")}
        if not members:
            continue
        required = FanEntityFeature.TURN_ON | FanEntityFeature.TURN_OFF if domain == "fan" else 0
        if (
            not hass.services.has_service(domain, "turn_on")
            or not hass.services.has_service(domain, "turn_off")
            or not all(_supports_pair(hass, entity, required) for entity in members)
        ):
            return None
        selected.update(members)
        domains += 1
    if domains < 2:
        return None
    return {
        "start": "combined.turn_on",
        "end": "combined.turn_off",
        "entities": sorted(selected),
        "explicit": True,
        "combined": True,
    }


def panel_options(hass: HomeAssistant, raw: Any) -> list[dict[str, Any]]:
    """Offer pairs for the selected entities using the same rules as dispatch."""
    target = normalize_target(raw)
    options = []
    for start, end in _PANEL_PAIRS.items():
        domain, _, service = start.partition(".")
        if not hass.services.has_service(domain, service) or not hass.services.has_service(
            domain, end.partition(".")[2]
        ):
            continue
        entities = sorted(resolve_targets(hass, start, target))
        if not entities or any(not entity.startswith(f"{domain}.") for entity in entities):
            continue
        required = _PAIR_FEATURES.get(domain, 0)
        if not all(_supports_pair(hass, entity, required) for entity in entities):
            continue
        option = {"start": start, "end": end, "entities": entities}
        if start in _EXPLICIT_PAIRS:
            option["explicit"] = True
        options.append(option)
    if combined := _combined_option(hass, target):
        options.append(combined)
    return options


def panel_plan(hass: HomeAssistant, data: dict) -> dict:
    """Revalidate a panel preview, then freeze only the displayed entities."""
    if any(key in data for key in ("start_sequence", "end_sequence", *TARGET_FIELDS)):
        raise InvalidActionError("Use only the previewed panel target")
    for pair in panel_options(hass, data.get("target")):
        if (
            pair["entities"] == data["panel_entities"]
            and pair["start"] == data.get("start_action")
            and pair["end"] == data.get("end_action")
            and pair.get("explicit")
        ):
            if not pair.get("combined"):
                return {**data, "target": {"entity_id": pair["entities"]}}
            plan = {
                key: value
                for key, value in data.items()
                if key not in ("target", "start_action", "end_action")
            }
            for key, service in (("start_sequence", "turn_on"), ("end_sequence", "turn_off")):
                plan[key] = [
                    {"action": f"{domain}.{service}", "target": {"entity_id": members}}
                    for domain in _BINARY
                    if (members := [e for e in pair["entities"] if e.startswith(f"{domain}.")])
                ]
            return plan
    raise InvalidActionError("Targets or capabilities changed. Select the target again")


def _freeze(hass: HomeAssistant, sequence: list[dict], *, starting: bool = False) -> list[dict]:
    """Freeze selected service targets. Never expand an empty selector into all."""
    # YAML anchors can share the same data mapping across steps. Converting
    # one legacy entity_id to a target must not edit another call's payload.
    steps = [deepcopy(step) for step in sequence]
    for step in steps:
        if not isinstance(step, dict):
            raise InvalidActionError("Each step must be an action object")
        if "enabled" in step:
            enabled = static_enabled(step)
            if starting and enabled is None and isinstance(step["enabled"], str):
                # The start runs now. Use HA's limited template environment
                # once, so the journal and the script see the same decision.
                try:
                    flag = Template(step["enabled"], hass)
                    enabled = bool(flag.async_render(limited=True))
                except TemplateError as err:
                    raise InvalidActionError(
                        f"Invalid run_for start enabled template: {err}"
                    ) from err
            if enabled is not None:
                step["enabled"] = enabled
        # HA also accepts a literal name under the legacy service_template
        # key. Treat it as the same action for selection, pairing and recovery.
        # Leave ambiguous inputs for HA's mutually exclusive field check.
        legacy = step.get("service_template")
        if (
            "action" not in step
            and "service" not in step
            and isinstance(legacy, str)
            and not is_template_string(legacy)
        ):
            step["action"] = step.pop("service_template")
        action = _action(step)
        if not isinstance(action, str):
            continue
        if not is_template_string(action):
            # Match HA's service-name normalization before pair detection.
            action = action.lower()
            step["action" if "action" in step else "service"] = action
        if step.get("enabled") is False:
            continue
        target = step.get("target")
        data = step.get("data")
        if action in _PAIRED:
            # HA flattens selectors into service data. A second selector
            # there could turn on devices missing from the frozen end step.
            for field in ("data", "data_template"):
                payload = step.get(field, {})
                if not isinstance(payload, dict):
                    raise InvalidActionError("Use a mapping for paired run_for service data")
                # HA renders keys as well as values before merging service
                # data and target. A dynamic key could add a second selector.
                if any(not isinstance(key, str) or is_template_string(key) for key in payload):
                    raise InvalidActionError("Paired run_for service data keys must be literal")
                hidden = set(payload).intersection(TARGET_FIELDS)
                if field == "data" and target is None and "entity_id" not in step:
                    hidden.discard("entity_id")  # Converted to a frozen target below.
                if hidden:
                    raise InvalidActionError("Put paired run_for selectors together in target")
        if target is not None and (
            "entity_id" in step
            or (
                isinstance(data, dict)
                and "entity_id" in data
                and (
                    uses_entity_targets(hass, action)
                    or (isinstance(target, dict) and "entity_id" in target)
                )
            )
        ):
            raise InvalidActionError("Specify run_for targets only once")
        if target is None:
            supplied = step.get("entity_id") or (
                data.get("entity_id")
                if uses_entity_targets(hass, action) and isinstance(data, dict)
                else None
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
        target = normalize_target(target)
        if "exclude" in target and not uses_entity_targets(hass, action):
            raise InvalidActionError("Exclusions require an entity action")
        if set(target) == {"device_id"} and not uses_entity_targets(hass, action):
            ids = target["device_id"]
            ids = [ids] if isinstance(ids, str) else ids
            devices = dr.async_get(hass)
            if not all(devices.async_get(device_id) for device_id in ids):
                raise InvalidActionError("Unknown device in run_for target")
            step["target"] = {"device_id": sorted(set(ids))}
            continue
        entities = sorted(resolve_targets(hass, action, target))
        if not entities or (
            action in _PAIRED
            and any(not e.startswith(action.split(".")[0] + ".") for e in entities)
        ):
            raise InvalidActionError(f"No matching entities or incompatible targets for {action}")
        step["target"] = {"entity_id": entities}
    return steps


def _disabled_pair_targets(hass: HomeAssistant, step: dict, action: str) -> set[str]:
    """Find known counterparts even in a partially stale, disabled step."""
    # Merge in HA dispatch order. Never render templates from a disabled
    # action. Unlike an active selection, each known target here matters
    # even if another member of the same list can no longer be resolved.
    selectors = {}
    for field in ("data", "data_template", "target"):
        values = step.get(field)
        if isinstance(values, dict):
            selectors.update({key: values[key] for key in TARGET_KEYS if key in values})
    if "entity_id" in step:
        selectors["entity_id"] = step["entity_id"]
    matched = set()
    for key, raw in selectors.items():
        for value in raw if isinstance(raw, list) else [raw]:
            if not isinstance(value, str) or is_template_string(value):
                continue
            for item in value.split(",") if key == "entity_id" else [value]:
                if item.strip():
                    matched.update(resolve_targets(hass, action, {key: item.strip()}))
    return matched


def _pair_flags(
    hass: HomeAssistant, steps: list[dict], actions: set[str]
) -> tuple[set[str], set[str]]:
    """Find explicit pairs disabled for a device, ignoring stale placeholders."""
    active: set[str] = set()
    disabled: set[str] = set()
    for step in steps:
        action = _action(step)
        if not isinstance(action, str) or action not in actions:
            continue
        if step.get("enabled") is not False:
            # Active paired steps already have concrete entity lists.
            active.update(step["target"]["entity_id"])
            continue
        disabled.update(_disabled_pair_targets(hass, step, action))
    return active, disabled - active


def build_sequences(hass: HomeAssistant, data: dict[str, Any]) -> tuple[list[dict], list[dict]]:
    """Accept both HA's flattened target arguments and nested service data."""
    flat = {key: data[key] for key in TARGET_FIELDS if key in data}
    if flat and "target" in data:
        raise InvalidActionError("Provide either target or top-level selectors")
    target = data.get("target", flat)
    start, end = data.get("start_sequence"), data.get("end_sequence")
    shorthand = start is None and end is None
    if start is not None and end is not None and target:
        raise InvalidActionError("Put targets in each explicit run_for sequence")
    if (start is not None and data.get("start_action")) or (
        end is not None and data.get("end_action")
    ):
        raise InvalidActionError("Provide either an action or a sequence for each half of run_for")
    start_action = data.get("start_action")
    if start_action and not is_template_string(start_action):
        start_action = start_action.lower()
    end_action = data.get("end_action") or INVERSE_ACTIONS.get(start_action)
    if start is None:
        if not start_action or not target:
            raise InvalidActionError("Provide start_sequence or a target and start_action")
        start = [{"action": start_action, "target": target}]
    if end is None:
        if not end_action or not target:
            raise InvalidActionError("Provide end_sequence or a target and a matching end action")
        if is_template_string(end_action):
            raise InvalidActionError("A shorthand end action must be a literal service")
        end = [{"action": end_action, "target": target}]
    if not start or not end:
        raise InvalidActionError("Both run_for sequences must be non-empty")
    start_steps, end_steps = _freeze(hass, start, starting=True), _freeze(hass, end)
    if all(step.get("enabled", True) is False for step in start_steps):
        raise InvalidActionError("At least one run_for start step must be enabled")
    if shorthand and start_steps[0]["target"] != end_steps[0]["target"]:
        raise InvalidActionError(
            "Start and end actions must target the same entities. "
            "Use explicit sequences for different targets"
        )
    validate_end_services(hass, end_steps)
    if any(step.get("enabled") is False for step in (*start_steps, *end_steps)):
        starts, disabled_starts = _pair_flags(hass, start_steps, set(INVERSE_ACTIONS))
        ends, disabled_ends = _pair_flags(hass, end_steps, set(INVERSE_ACTIONS.values()))
        if starts & disabled_ends or ends & disabled_starts:
            raise InvalidActionError("Both actions of a declared run_for pair must be enabled")
    return start_steps, end_steps


def validate_end_services(hass: HomeAssistant, end: list[dict]) -> None:
    """Catch unavailable direct services before a paired start can have effects."""
    active = [step for step in end if step.get("enabled", True) is not False]
    if not active:
        raise InvalidActionError("At least one run_for end step must be enabled")
    for step in active:
        action = _action(step)
        # Another step (even just a delay) cannot guarantee this end
        # action will run. Never render an end template ahead of time.
        if action in INVERSE_ACTIONS.values() and step.get("enabled", True) is not True:
            raise InvalidActionError("The paired end action must be enabled with a literal value")
        if (
            step.get("enabled", True) is not True
            or not isinstance(action, str)
            or is_template_string(action)
        ):
            continue
        domain, _, service = action.partition(".")
        handler = hass.services.async_services_for_domain(domain).get(service)
        if not service or not handler:
            raise InvalidActionError(f"The run_for end action {action} is unavailable")
        if action in INVERSE_ACTIONS.values():
            # A service schema accepts any syntactically valid entity ID.
            # A registered entity may still be loading, but a typo in a
            # direct end target must not leave the start without an end.
            for entity in step["target"]["entity_id"]:
                if hass.states.get(entity) is None and er.async_get(hass).async_get(entity) is None:
                    raise InvalidActionError(f"Unknown paired run_for end target: {entity}")
        response = step.get("response_variable") is not None
        if (response and handler.supports_response == SupportsResponse.NONE) or (
            not response and handler.supports_response == SupportsResponse.ONLY
        ):
            raise InvalidActionError(f"Invalid response_variable for run_for end action {action}")
        # HA's script schema validates the step but not the service payload.
        # Match HA's merge order without rendering templates ahead of time,
        # and don't let a service validator mutate the persisted job.
        parts = [step.get(field, {}) for field in ("data", "data_template", "target")]
        if not handler.schema or any(not isinstance(part, dict) for part in parts):
            continue
        payload = {key: value for part in parts for key, value in part.items()}
        if is_template_string(str(payload)):
            continue
        try:
            handler.schema(deepcopy(payload))
        except Exception as err:
            raise InvalidActionError(f"Invalid run_for end action {action}: {err}") from err


def start_segments(start: list[dict], end: list[dict]) -> list[slice]:
    """Journal each consecutive direct turn-on only when it can be reached.

    Keep the remainder of the HA script intact, including all control flow.
    """
    boundaries = [0]
    if paired_end_targets(end):
        first = True
        for index, step in enumerate(start):
            if step.get("enabled", True) is False:
                continue
            inverse = INVERSE_ACTIONS.get(_action(step))
            if (
                step.get("enabled", True) is not True
                or not inverse
                or not inverse.endswith(".turn_off")
            ):
                break
            if not first:
                boundaries.append(index)
            first = False
    boundaries.append(len(start))
    return [slice(left, right) for left, right in pairwise(boundaries)]


def recovery_sequence(
    hass: HomeAssistant, start: list[dict], end: list[dict], previous: list[dict] | None = None
) -> tuple[list[dict], bool]:
    """Pair the initial direct turn-on steps with known, literal turn-off targets.

    Never cross a delay, condition or arbitrary action to infer further effects.
    A partial rollback still requires a visible record for manual review.
    """
    allowed = paired_end_targets(end)
    recovery = paired_end_targets(previous) if previous else {}
    direct = True
    incomplete = False
    for step in start:
        if step.get("enabled", True) is False:
            continue
        action = _action(step)
        inverse = INVERSE_ACTIONS.get(action)
        if (
            not inverse
            or not inverse.endswith(".turn_off")
            or step.get("enabled", True) is not True
        ):
            direct = False
            continue
        for entity in step["target"]["entity_id"]:
            if entity in recovery.get(inverse, ()):
                continue
            if (
                direct
                and entity in allowed.get(inverse, ())
                and hass.states.is_state(entity, "off")
            ):
                recovery.setdefault(inverse, set()).add(entity)
            else:
                incomplete = True
    return [
        {"action": action, "target": {"entity_id": sorted(entities)}}
        for action, entities in recovery.items()
    ], incomplete


async def async_confirm_off(hass: HomeAssistant, sequence: list[dict]) -> bool:
    """Wait for reports from all paired targets without repeating a command."""
    entities = {entity for step in sequence for entity in step["target"]["entity_id"]}

    def all_off() -> bool:
        return all(hass.states.is_state(entity, "off") for entity in entities)

    if all_off():
        return True
    changed = asyncio.Event()

    @callback
    def wake(_event):
        changed.set()

    unsubscribe = async_track_state_change_event(hass, list(entities), wake)
    try:
        async with asyncio.timeout(OFF_CONFIRMATION_SECONDS):
            while not all_off():
                await changed.wait()
                changed.clear()
        return True
    except TimeoutError:
        return all_off()
    finally:
        unsubscribe()

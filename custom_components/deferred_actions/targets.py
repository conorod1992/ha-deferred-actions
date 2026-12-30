"""Resolve only static, directly addressed service targets with HA's registry rules."""

from __future__ import annotations

from collections.abc import Callable, Iterator
from dataclasses import dataclass, field
from typing import Any

from homeassistant.const import EVENT_SERVICE_REGISTERED, STATE_UNAVAILABLE, Platform
from homeassistant.core import HomeAssistant, ServiceCall, callback, valid_entity_id
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.area_registry import EVENT_AREA_REGISTRY_UPDATED
from homeassistant.helpers.device_registry import EVENT_DEVICE_REGISTRY_UPDATED
from homeassistant.helpers.entity_component import DATA_INSTANCES
from homeassistant.helpers.event import async_track_state_change_event
from homeassistant.helpers.floor_registry import EVENT_FLOOR_REGISTRY_UPDATED
from homeassistant.helpers.label_registry import EVENT_LABEL_REGISTRY_UPDATED
from homeassistant.helpers.template import is_template_string

from .const import DOMAIN, SAFE_ACTIONS
from .models import InvalidActionError, literal_entities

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


TARGET_KEYS = ("entity_id", "device_id", "area_id", "floor_id", "label_id")
TARGET_FIELDS = (*TARGET_KEYS, "exclude")
_ENTITY_DOMAINS = frozenset(Platform) | {"homeassistant", "input_boolean"}
# Core domains whose actions can still be loading when HA starts. A registered
# service always takes precedence, including integrations outside this fallback.
_TURN_DOMAINS = {
    "alert",
    "automation",
    "climate",
    "fan",
    "humidifier",
    "input_boolean",
    "light",
    "media_player",
    "remote",
    "script",
    "siren",
    "switch",
}
_EXPECTED_TURN = {
    "turn_on": _TURN_DOMAINS | {"camera", "scene", "water_heater"},
    "turn_off": _TURN_DOMAINS | {"camera", "water_heater"},
    "toggle": _TURN_DOMAINS | {"cover", "valve"},
}
# Only infer a domain mismatch for known entity actions. Cross-domain
# helpers such as homeassistant.turn_off and custom services stay unrestricted.
_DOMAIN_ACTIONS = {
    **SAFE_ACTIONS,
    "input_boolean": {"turn_on", "turn_off", "toggle"},
    "input_number": {"set_value", "increment", "decrement"},
}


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
    domain, _, service = action.lower().partition(".")
    # Calling a named script passes its service data as variables. Only
    # script management services select script entities.
    if domain == "script":
        return service in {"turn_on", "turn_off", "toggle"}
    return domain in _ENTITY_DOMAINS or domain in hass.data.get(DATA_INSTANCES, {})


def enabled_steps(sequence: list | dict) -> Iterator[dict]:
    """Visit actual script steps, never action-shaped objects in service data."""
    for step in sequence if isinstance(sequence, list) else [sequence]:
        if not isinstance(step, dict) or static_enabled(step) is not True:
            continue
        yield step
        for key in ("then", "else", "default", "sequence", "parallel"):
            if key in step:
                yield from enabled_steps(step[key])
        if isinstance(step.get("repeat"), dict):
            yield from enabled_steps(step["repeat"].get("sequence", []))
        choices = step.get("choose", [])
        for choice in choices if isinstance(choices, list) else [choices]:
            if isinstance(choice, dict):
                yield from enabled_steps(choice.get("sequence", []))


def known_entity_action(hass: HomeAssistant, action: str) -> bool:
    """Distinguish device commands from custom services carrying opaque data."""
    domain, _, service = action.lower().partition(".")
    handler = hass.services.async_services_for_domain(domain).get(service)
    return (
        (domain == "homeassistant" and service in _EXPECTED_TURN)
        or service in _DOMAIN_ACTIONS.get(domain, ())
        or bool(handler and handler.schema and cv.is_entity_service_schema(handler.schema))
    )


def validate_required_targets(hass: HomeAssistant, sequence: list[dict]) -> None:
    """Catch missing entity selectors without evaluating a job's templates."""
    for step in enabled_steps(sequence):
        action = step.get("action") or step.get("service") or step.get("service_template")
        if not isinstance(action, str) or is_template_string(action):
            continue
        if not known_entity_action(hass, action):
            continue
        parts = [step.get(field, {}) for field in ("data", "data_template", "target")]
        if any(not isinstance(part, dict) for part in parts):
            continue  # A template can supply the entire mapping.
        if any(is_template_string(str(key)) for part in parts for key in part):
            continue
        selectors = {k: v for part in parts for k, v in part.items() if k in TARGET_KEYS}
        if "entity_id" in step:
            selectors["entity_id"] = step["entity_id"]
        if not any(
            isinstance(item, str)
            and item.strip()
            and (key != "entity_id" or item.strip() != "none")
            for key, raw in selectors.items()
            for item in (raw if isinstance(raw, list) else [raw])
        ):
            raise InvalidActionError(f"Choose a target for {action}.")


def _normalize_ids(hass: HomeAssistant, target: dict[str, Any]) -> dict[str, Any] | None:
    selection = dict(target)
    if "entity_id" in selection:
        # HA permits registry IDs in script targets. Resolve them at dispatch
        # for ordinary jobs and once at creation for both halves of run_for.
        raw = selection["entity_id"]
        items = [raw] if isinstance(raw, str) else raw
        if not isinstance(items, list):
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
    return selection


def _select(
    hass: HomeAssistant, action: str, target: dict[str, Any], *, expand_group: bool = False
) -> SelectedEntities | None:
    domain, _, service = action.lower().partition(".")
    selection = _normalize_ids(hass, target)
    if selection is None:
        return None
    if "exclude" in selection:
        excluded = selection["exclude"]
        if not isinstance(excluded, dict) or "exclude" in excluded:
            return None
        selection["exclude"] = _normalize_ids(hass, excluded)
        if selection["exclude"] is None:
            return None
    if TargetSelection is not None:
        selector = TargetSelection(selection)
    else:
        kwargs = {"hass": hass} if "hass" in ServiceCall.__slots__ else {}
        selector = ServiceCall(domain=domain, service=service, data=selection, **kwargs)
    return async_extract_referenced_entity_ids(hass, selector, expand_group=expand_group)


def validate_reload_targets(hass: HomeAssistant, sequence: list[dict]) -> None:
    """Reject explicit reloads of this scheduler, including saved legacy jobs."""
    for step in enabled_steps(sequence):
        action = step.get("action") or step.get("service") or step.get("service_template")
        if not isinstance(action, str) or action.lower() != "homeassistant.reload_config_entry":
            continue
        own = {entry.entry_id for entry in hass.config_entries.async_entries(DOMAIN)}
        data = {}
        for key in ("data", "data_template", "target"):
            part = step.get(key)
            if isinstance(part, dict):
                data.update(part)
        if "entity_id" in step:
            data["entity_id"] = step["entity_id"]
        message = "Deferred Actions cannot reload its own configuration entry"
        if str(data.get("entry_id")) in own:
            raise InvalidActionError(message)
        target = {key: data[key] for key in TARGET_FIELDS if key in data}
        if not target or is_template_string(str(target)):
            continue
        selected = _select(hass, action.lower(), target)
        if not selected:
            continue
        for entity in selected.referenced | selected.indirectly_referenced:
            if (row := er.async_get(hass).async_get(entity)) and row.config_entry_id in own:
                raise InvalidActionError(message)
        for device_id in selected.referenced_devices:
            device = dr.async_get(hass).async_get(device_id)
            if not device:
                continue
            entry_id = getattr(device, "config_entry_id", None)
            if entry_id in own or (entry_id is None and own.intersection(device.config_entries)):
                raise InvalidActionError(message)


def _entities(hass: HomeAssistant, action: str, selected: SelectedEntities) -> set[str]:
    """Keep explicit and frozen IDs, even when also selected indirectly."""
    if not selected.indirectly_referenced:
        return selected.referenced
    registry = er.async_get(hass)
    domain, _, service = action.lower().partition(".")
    expected = _EXPECTED_TURN.get(service) if domain == "homeassistant" else None
    # HA can include disabled entries assigned directly to an area or label.
    # Missing registry entries and unavailable states are not evidence of disabling.
    entities = set(selected.referenced)
    for entity in selected.indirectly_referenced:
        member = entity.partition(".")[0]
        if domain != "homeassistant" and member != domain:
            continue
        if expected is not None and (
            member == "homeassistant"
            or (member not in expected and not hass.services.has_service(member, service))
        ):
            continue
        if (entry := registry.async_get(entity)) is None or not entry.disabled:
            entities.add(entity)
    return entities


def _missing_selection(selected: SelectedEntities) -> bool:
    return any(
        (
            selected.missing_devices,
            selected.missing_areas,
            selected.missing_floors,
            selected.missing_labels,
        )
    )


def _validate_excluded_groups(hass: HomeAssistant, entities: set[str]) -> None:
    """HA silently drops groups with no membership data during expansion."""
    pending = {entity for entity in entities if entity.startswith("group.")}
    checked: set[str] = set()
    while pending:
        group = pending.pop()
        checked.add(group)
        state = hass.states.get(group)
        members = state.attributes.get("entity_id") if state else None
        if not isinstance(members, (list, tuple)) or not members:
            raise InvalidActionError(f"Cannot determine excluded group members for {group}")
        for member in members:
            if not isinstance(member, str) or not valid_entity_id(member):
                raise InvalidActionError(f"Invalid excluded group member in {group}")
            if member.startswith("group.") and member not in checked:
                pending.add(member)


def resolve_targets(hass: HomeAssistant, action: str, target: dict[str, Any]) -> set[str]:
    """Freeze a run_for target only when every selector is accounted for."""
    subtract: set[str] = set()
    if excluded := target.get("exclude"):
        # HA reports missing selectors only for the positive selection. A
        # misspelled exclusion must never silently widen a paired operation.
        omit = _select(hass, action, excluded)
        if (
            omit is None
            or _missing_selection(omit)
            or any(
                hass.states.get(entity) is None and er.async_get(hass).async_get(entity) is None
                for entity in omit.referenced
            )
        ):
            raise InvalidActionError("Unknown selector in excluded run_for targets")
        _validate_excluded_groups(hass, omit.referenced)
        if TargetSelection is None or not hasattr(TargetSelection({}), "exclude"):
            # Old HA cannot reproduce the registry rules for exclusions
            # (e.g. hidden entities). Literal entity subtraction is exact.
            if set(excluded) != {"entity_id"}:
                raise InvalidActionError("This HA version can only exclude individual entities")
            expanded = _select(hass, action, excluded, expand_group=True)
            if expanded is None or not expanded.referenced:
                raise InvalidActionError("No matching entities in excluded run_for targets")
            subtract = expanded.referenced
            target = {key: value for key, value in target.items() if key != "exclude"}
    # HA entity services expand generic groups before applying exclusions.
    # Freeze their members now so later edits cannot widen either half.
    # Custom services and named scripts receive a group id as literal data.
    selection = _select(hass, action, target, expand_group=uses_entity_targets(hass, action))
    return (
        set()
        if selection is None or _missing_selection(selection)
        else _entities(hass, action, selection) - subtract
    )


@dataclass
class TargetStatus:
    """No assumptions about templates or branches that may never run."""

    ready: set[str] = field(default_factory=set)
    missing: set[str] = field(default_factory=set)
    incompatible: set[str] = field(default_factory=set)
    unresolved: bool = False
    registry_bound: bool = False
    missing_services: set[tuple[str, str]] = field(default_factory=set)

    @property
    def warning(self) -> str | None:
        parts = sorted(self.missing | self.incompatible)
        if self.unresolved:
            parts.append("unresolved selection or no matching entities in selected device or area")
        return ("Unavailable targets: " + ", ".join(parts))[:500] if parts else None


def blocking_targets(
    hass: HomeAssistant, sequence: list[dict], *, independent: bool
) -> TargetStatus | None:
    """Wait only when dispatch cannot begin. Never rewrite a user's script."""
    for step in sequence:
        if static_enabled(step) is False:
            continue
        status = inspect_targets(hass, [step])
        # A visible state alone does not mean its service has loaded.
        if status.ready and not status.missing_services:
            return None
        if not independent:
            # HA controls ordering, conditions, delays and dynamic steps.
            # No later target should delay the first enabled step.
            if status.missing_services or status.missing or status.unresolved:
                return status
            return None

    if independent:
        # Only generated turn-offs dispatch independently. With none
        # dispatchable, wake when any domain or entity becomes available.
        status = inspect_targets(hass, sequence)
        if status.missing_services or status.missing or status.unresolved:
            return status
    return None


def inspect_targets(
    hass: HomeAssistant, sequence: list[dict], *, startup: bool = False
) -> TargetStatus:
    """Inspect unconditional service steps only, ignoring metadata and conditions."""
    status = TargetStatus()
    for step in sequence:
        action = step.get("action") or step.get("service") or step.get("service_template")
        if not isinstance(action, str) or static_enabled(step) is not True:
            continue
        explicit = step.get("target", {})
        if not isinstance(explicit, dict) or is_template_string(action):
            continue
        # Mirror HA's service data merge order, with target overriding
        # data_template and data. A custom service may use these keys as
        # ordinary payload, so only infer them for HA entity components.
        entity_service = uses_entity_targets(hass, action)
        data_targets = {}
        dynamic_selectors = False
        for data_key in ("data", "data_template"):
            data = step.get(data_key)
            if isinstance(data, dict):
                if any(isinstance(key, str) and is_template_string(key) for key in data):
                    dynamic_selectors = True
                data_targets.update({key: data[key] for key in TARGET_FIELDS if key in data})
            elif isinstance(data, str) and is_template_string(data):
                dynamic_selectors = True
        target = data_targets.copy() if entity_service else {}
        target.update(explicit)
        # HA applies the legacy step-level entity_id last, replacing only
        # that field while retaining other explicit selectors.
        if "entity_id" in step:
            target["entity_id"] = step["entity_id"]
        if is_template_string(str(target)):
            continue
        domain, _, service = action.lower().partition(".")
        # A helper with no registered service may not have an EntityComponent
        # yet. Wait for its registration before interpreting service data.
        # Once loaded, custom payloads must not become entity requirements.
        possible = target or data_targets
        if (
            service
            and (startup or any(possible.get(key) for key in TARGET_KEYS))
            and not hass.services.has_service(domain, service)
            and not is_template_string(str(possible))
        ):
            status.missing_services.add((domain, service))
        if entity_service and dynamic_selectors:
            # HA can render an entire mapping or add a selector key. A
            # partial static selection must never veto that runtime call.
            continue
        if not any(target.get(key) for key in TARGET_KEYS):
            if entity_service and any(key in target for key in TARGET_KEYS):
                status.unresolved = True
            continue
        if target.get("entity_id") == "all":
            continue
        if target.get("entity_id") == "none":
            # "none" opts out of explicit entities, not device or area
            # selection. With no other selectors this is a fixed no-op.
            del target["entity_id"]
            if not any(target.get(key) for key in TARGET_KEYS):
                if entity_service:
                    status.incompatible.add("no entities selected")
                continue
        selected = _select(hass, action, target)
        if selected is None:
            status.unresolved = True
            continue
        # A registry ID can follow a rename while a literal ID cannot.
        if set(target) != {"entity_id"} or not selected.referenced.issubset(
            literal_entities(target["entity_id"])
        ):
            status.registry_bound = True
        entities = _entities(hass, action, selected)
        # Integrations can address a device directly without providing a
        # corresponding entity. Only rely on HA's registry for those targets.
        direct: set[str] = set()
        if not entity_service:
            direct.update(selected.referenced_devices - selected.missing_devices)
            direct.update(selected.referenced_areas - selected.missing_areas)
            status.ready.update(direct)
        if (not entities and not direct) or _missing_selection(selected):
            status.unresolved = True
        expected = _EXPECTED_TURN.get(service) if domain == "homeassistant" else None
        pending_domains: set[tuple[str, str]] = set()
        if expected is not None and not entities:
            # An empty selection already waits for registry changes. Wake on
            # registration too, in case a custom domain becomes routable.
            pending_domains.update(
                (entity.partition(".")[0], service) for entity in selected.indirectly_referenced
            )
        for entity in entities:
            # The generic service can be registered before its destination.
            # A restored state alone must not count as a dispatchable command.
            member = entity.partition(".")[0]
            unroutable = (
                expected is not None
                and member != "group"
                and (member == "homeassistant" or not hass.services.has_service(member, service))
            )
            if unroutable and (member in expected or member not in _ENTITY_DOMAINS):
                pending_domains.add((member, service))
                status.missing.add(entity)
                continue
            if service in _DOMAIN_ACTIONS.get(domain, ()) and not entity.startswith(
                (f"{domain}.", "group.")
            ):
                status.incompatible.add(f"{entity} (expected {domain})")
                continue
            state = hass.states.get(entity)
            if state is None or state.state == STATE_UNAVAILABLE:
                status.missing.add(entity)
            elif unroutable:
                # Preserve explicit IDs in diagnostics. An online sensor
                # cannot by itself make a generic command executable.
                status.incompatible.add(f"{entity} (no {service} action)")
            else:
                status.ready.add(entity)
        # In normal operation a missing downstream service must not hold up
        # other ready domains. During startup listen for every late service.
        if startup or not status.ready:
            status.missing_services.update(pending_domains)
    return status


@callback
def async_watch_targets(
    hass: HomeAssistant, targets: TargetStatus, recheck: Callable[[], None]
) -> Callable[[], None]:
    """Wake a scheduled job on relevant state, membership or service changes."""
    listeners: list[Callable[[], None]] = []

    @callback
    def state_changed(event):
        state = event.data.get("new_state")
        if state is not None and state.state != STATE_UNAVAILABLE:
            recheck()

    @callback
    def registry_changed(_event):
        recheck()

    @callback
    def registered(event):
        if (event.data.get("domain"), event.data.get("service")) in targets.missing_services:
            recheck()

    if targets.missing:
        listeners.append(async_track_state_change_event(hass, list(targets.missing), state_changed))
    if targets.unresolved or targets.registry_bound:
        for event_type in (
            er.EVENT_ENTITY_REGISTRY_UPDATED,
            EVENT_DEVICE_REGISTRY_UPDATED,
            EVENT_AREA_REGISTRY_UPDATED,
            EVENT_FLOOR_REGISTRY_UPDATED,
            EVENT_LABEL_REGISTRY_UPDATED,
        ):
            listeners.append(hass.bus.async_listen(event_type, registry_changed))
    if targets.missing_services:
        listeners.append(hass.bus.async_listen(EVENT_SERVICE_REGISTERED, registered))

    @callback
    def unsubscribe():
        for remove in listeners:
            remove()

    return unsubscribe

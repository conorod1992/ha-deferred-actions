"""Data models and safe formatting helpers for Deferred Actions."""

from __future__ import annotations

import json
from dataclasses import asdict, dataclass, field
from datetime import UTC, datetime, timedelta, tzinfo
from enum import StrEnum
from typing import Any

from homeassistant.core import valid_entity_id
from homeassistant.helpers.json import json_dumps

from .const import INVERSE_ACTIONS


class JobStatus(StrEnum):
    """A deferred job state."""

    PENDING = "pending"
    PAUSED = "paused"
    EXECUTING = "executing"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    FAILED = "failed"
    MISSED = "missed"
    SKIPPED = "skipped"
    EXPIRED = "expired"


class DeferredActionsError(Exception):
    """Base error with a stable API code."""

    code = "deferred_actions_error"


class JobNotFoundError(DeferredActionsError):
    """No job matched a selector."""

    code = "not_found"


class AmbiguousJobError(DeferredActionsError):
    """Several jobs matched a selector."""

    code = "ambiguous"

    def __init__(self, candidates: list[dict[str, Any]]) -> None:
        super().__init__("Several deferred actions match; choose one by ID")
        self.candidates = candidates


class InvalidActionError(DeferredActionsError):
    code = "invalid_action"


class InvalidTimeError(DeferredActionsError):
    code = "invalid_time"


class InvalidStatusError(DeferredActionsError):
    code = "invalid_status"


class RevisionConflictError(DeferredActionsError):
    code = "revision_conflict"


class ConflictError(DeferredActionsError):
    code = "job_key_conflict"


class BulkConfirmationError(DeferredActionsError):
    code = "bulk_confirmation_required"


class ExecutionFailedError(DeferredActionsError):
    code = "execution_failed"


class InvalidConditionError(DeferredActionsError):
    code = "invalid_condition"


class UnsafeActionError(DeferredActionsError):
    code = "unsafe_action"


class StorageError(DeferredActionsError):
    """A durable queue transition could not be confirmed."""

    code = "storage_unavailable"


class ManagerUnavailableError(DeferredActionsError):
    code = "not_loaded"


def validate_json(value: Any) -> None:
    """Require the same data after encoding with HA's actual JSON encoder.

    Python's default encoder permits oversized integers, isolated surrogates
    and keys that collide after conversion to strings. These can prevent all
    subsequent Store writes or silently change an action across a restart.
    """
    try:
        if json.loads(json_dumps(value)) != value:
            raise ValueError("JSON encoding changes a value or field name")
    except (ValueError, TypeError, RecursionError, OverflowError) as err:
        raise ValueError("Use JSON values Home Assistant can store without conversion") from err


def utc_now() -> datetime:
    """Return an aware UTC timestamp."""
    return datetime.now(UTC)


def local_isoformat(value: datetime, zone: tzinfo) -> str:
    """Keep the original UTC offset when local time is outside years 1 through 9999."""
    try:
        return value.astimezone(zone).isoformat()
    except OverflowError:
        # A valid UTC cutoff can cross the calendar boundary when displayed.
        # Publishing a response must never invalidate a committed transaction.
        return value.isoformat()


def ensure_utc(value: datetime, field_name: str = "execute_at") -> datetime:
    """Require an aware datetime and normalize it to UTC."""
    if value.tzinfo is None or value.utcoffset() is None:
        raise InvalidTimeError(f"{field_name} must include an explicit UTC offset")
    return value.astimezone(UTC)


@dataclass(frozen=True, slots=True)
class JobSelector:
    """Resolve the current record and its revision together under the mutation lock."""

    job_id: str | None
    job_key: str | None
    expected_revision: int | None


@dataclass(slots=True)
class DeferredJob:
    """Persistent deferred action record."""

    id: str
    name: str
    execute_at: datetime
    sequence: list[dict[str, Any]]
    created_at: datetime
    modified_at: datetime
    description: str | None = None
    status: JobStatus = JobStatus.PENDING
    completed_at: datetime | None = None
    job_key: str | None = None
    tags: list[str] = field(default_factory=list)
    source: str = "unknown"
    target_entities: list[str] = field(default_factory=list)
    explicit_target_entities: list[str] = field(default_factory=list)
    condition_entities: list[str] = field(default_factory=list)
    conditions: list[dict[str, Any]] = field(default_factory=list)
    condition_failure: str = "skip"
    overdue_policy: str | None = None
    overdue_grace: dict[str, float] | None = None
    valid_until: datetime | None = None
    attribution: dict[str, Any] = field(default_factory=dict)
    linkage: dict[str, Any] = field(default_factory=dict)
    last_error: str | None = None
    terminal_reason: str | None = None
    revision: int = 1

    def to_storage(self) -> dict[str, Any]:
        """Serialize the complete record for Home Assistant storage."""
        data = asdict(self)
        data["status"] = self.status.value
        for key in ("execute_at", "created_at", "modified_at", "completed_at", "valid_until"):
            value = data[key]
            data[key] = value.isoformat() if value else None
        return data

    @classmethod
    def from_storage(cls, data: dict[str, Any]) -> DeferredJob:
        """Deserialize and validate a stored job."""
        if not isinstance(data, dict):
            raise TypeError("Stored job must be an object")
        values = dict(data)
        if not isinstance(values.get("id"), str) or not values["id"]:
            raise ValueError("Stored job id is invalid")
        if not isinstance(values.get("name"), str) or not values["name"].strip():
            raise ValueError("Stored job name is invalid")
        if not isinstance(values.get("sequence"), list) or not values["sequence"]:
            raise ValueError("Stored job sequence is invalid")
        if not all(isinstance(action, dict) for action in values["sequence"]):
            raise ValueError("Stored job sequence contains a non-object action")
        for key in ("execute_at", "created_at", "modified_at"):
            values[key] = ensure_utc(datetime.fromisoformat(values[key]))
        if values.get("completed_at") is not None:
            values["completed_at"] = ensure_utc(datetime.fromisoformat(values["completed_at"]))
        if values.get("valid_until") is not None:
            values["valid_until"] = ensure_utc(
                datetime.fromisoformat(values["valid_until"]), "valid_until"
            )
        values.setdefault("condition_entities", [])
        values.setdefault("explicit_target_entities", list(values.get("target_entities", [])))
        values.setdefault("conditions", [])
        values.setdefault("condition_failure", "skip")
        values.setdefault("overdue_policy", None)
        values.setdefault("overdue_grace", None)
        values.setdefault("valid_until", None)
        values.setdefault("terminal_reason", None)
        for key in ("tags", "target_entities", "explicit_target_entities", "condition_entities"):
            if not isinstance(values.get(key), list) or not all(
                isinstance(item, str) for item in values[key]
            ):
                raise ValueError(f"Stored {key} is invalid")
        # These are indexes, not the action itself. Rebuild stale legacy
        # indexes rather than quarantining an otherwise valid job.
        values["conditions"] = normalize_conditions(values["conditions"])
        explicit = normalize_entity_ids(values["explicit_target_entities"])
        values["explicit_target_entities"] = explicit
        values["target_entities"] = merge_entity_ids(
            extract_entity_ids(values["sequence"]), explicit
        )
        values["condition_entities"] = extract_entity_ids(values["conditions"])
        if values.get("description") is not None and not isinstance(values["description"], str):
            raise ValueError("Stored description is invalid")
        if values.get("job_key") is not None and not isinstance(values["job_key"], str):
            raise ValueError("Stored job_key is invalid")
        for key in ("attribution", "linkage"):
            if not isinstance(values.get(key), dict):
                raise ValueError(f"Stored {key} is invalid")
        if not isinstance(values.get("source", "unknown"), str):
            raise ValueError("Stored source is invalid")
        for key in ("terminal_reason", "last_error"):
            if values.get(key) is not None and not isinstance(values[key], str):
                raise ValueError(f"Stored {key} is invalid")
        if not isinstance(values["attribution"].get("restricted", False), bool):
            raise ValueError("Stored restriction flag is invalid")
        for key in ("created_by_user_id", "execution_user_id"):
            user_id = values["attribution"].get(key)
            if user_id is not None and (not isinstance(user_id, str) or not user_id.strip()):
                raise ValueError("Stored attribution is invalid")
        if type(values.get("revision")) is not int or values["revision"] < 1:
            raise ValueError("Stored revision is invalid")
        if (
            not values["terminal_reason"]
            and values.get("last_error")
            and values.get("status") in {"cancelled", "expired", "skipped", "missed"}
        ):
            values["terminal_reason"] = values["last_error"]
            values["last_error"] = None
        if values["condition_failure"] not in {"skip", "cancel", "fail"}:
            raise InvalidConditionError("Stored condition_failure is invalid")
        if values["overdue_policy"] not in {
            None,
            "execute",
            "skip",
            "execute_within_grace",
        }:
            raise InvalidTimeError("Stored overdue_policy is invalid")
        if values["overdue_grace"] is not None:
            if not isinstance(values["overdue_grace"], dict):
                raise InvalidTimeError("Stored overdue_grace is invalid")
            try:
                grace_seconds = timedelta(
                    **{key: float(value) for key, value in values["overdue_grace"].items()}
                ).total_seconds()
            except (OverflowError, TypeError, ValueError) as err:
                raise InvalidTimeError("Stored overdue_grace is invalid") from err
            if grace_seconds < 0:
                raise InvalidTimeError("Stored overdue_grace is invalid")
        if values["valid_until"] and values["valid_until"] <= values["execute_at"]:
            raise InvalidTimeError("Stored valid_until must be after execute_at")
        values["status"] = JobStatus(values["status"])
        job = cls(**values)
        if job.linkage.get("phase") in ("starting", "recovering"):
            job._validate_recovery()
        return job

    @property
    def combined_end(self) -> bool:
        """Only unchanged panel-generated binary turn-offs may run independently."""
        if (
            self.linkage.get("operation") != "run_for"
            or self.linkage.get("combined") is not True
            or self.linkage.get("phase") is not None
            or len(self.sequence) < 2
        ):
            return False
        allowed = paired_end_targets(self.sequence)
        return len(allowed) == len(self.sequence) and all(
            step == {"action": action, "target": {"entity_id": sorted(entities)}} and entities
            for step, (action, entities) in zip(self.sequence, allowed.items(), strict=True)
        )

    def _validate_recovery(self) -> None:
        """Only a literal subset of the recorded end targets can be auto-recovered."""
        starting = self.linkage["phase"] == "starting"
        steps = self.linkage.get("recovery") if starting else self.sequence
        if (
            (starting and self.status != JobStatus.EXECUTING)
            or self.linkage.get("operation") != "run_for"
            or not isinstance(self.linkage.get("incomplete", False), bool)
            or not isinstance(steps, list)
        ):
            raise InvalidActionError("Invalid run_for recovery marker")
        if not steps:
            return  # Uncertain custom start, to be marked failed without replay.
        allowed = paired_end_targets(self.sequence)
        seen = set()
        for step in steps:
            if not isinstance(step, dict) or not isinstance(step.get("target"), dict):
                raise InvalidActionError("Invalid run_for recovery step")
            action = step.get("action")
            entities = normalize_entity_ids(step["target"].get("entity_id"))
            if (
                not entities
                or action not in allowed
                or action in seen
                or step != {"action": action, "target": {"entity_id": entities}}
                or not set(entities).issubset(allowed[action])
            ):
                raise InvalidActionError("Invalid run_for recovery targets")
            seen.add(action)

    def public_dict(self, local_tz: Any, now: datetime | None = None) -> dict[str, Any]:
        """Return JSON-safe public data with UTC and local time."""
        current = now or utc_now()
        data = self.to_storage()
        data["execute_at"] = self.execute_at.isoformat().replace("+00:00", "Z")
        data["execute_at_local"] = local_isoformat(self.execute_at, local_tz)
        data["valid_until"] = (
            self.valid_until.isoformat().replace("+00:00", "Z") if self.valid_until else None
        )
        data["valid_until_local"] = (
            local_isoformat(self.valid_until, local_tz) if self.valid_until else None
        )
        data["seconds_remaining"] = max(0, int((self.execute_at - current).total_seconds()))
        data["action_summary"] = (
            "Turn off the selected devices"
            if self.combined_end
            else summarize_sequence(self.sequence)
        )
        data["has_conditions"] = bool(self.conditions)
        return data


def normalize_conditions(conditions: Any) -> list[dict[str, Any]]:
    """Expand HA template shorthand to the portable dictionary form."""
    if not isinstance(conditions, list):
        raise InvalidConditionError("conditions must be a list")
    result = []
    for item in conditions:
        if isinstance(item, str) and ("{{" in item or "{%" in item):
            item = {"condition": "template", "value_template": item}
        if not isinstance(item, dict):
            raise InvalidConditionError("Expected a condition or a template")
        result.append(item)
    return result


def normalize_entity_ids(values: list[str]) -> list[str]:
    """Normalize explicit hints strictly, never dropping invalid selections."""
    if not isinstance(values, list) or not all(isinstance(item, str) for item in values):
        raise ValueError("target_entities must be a list of valid entity IDs")
    entities = [part.strip().lower() for item in values for part in item.split(",")]
    if not all(valid_entity_id(entity) for entity in entities):
        raise ValueError("target_entities must be a list of valid entity IDs")
    return list(dict.fromkeys(entities))


def paired_end_targets(sequence: list[dict]) -> dict[str, set[str]]:
    """Only direct, enabled turn-off steps can authorize automatic recovery."""
    allowed: dict[str, set[str]] = {}
    for step in sequence:
        if step.get("enabled", True) is False:
            continue
        action = step.get("action") or step.get("service")
        target = step.get("target")
        if (
            action not in INVERSE_ACTIONS.values()
            or not action.endswith(".turn_off")
            or step.get("enabled", True) is not True
            or not isinstance(target, dict)
            or set(target) != {"entity_id"}
        ):
            return {}
        entities = normalize_entity_ids(target["entity_id"])
        if not entities or any(
            entity.partition(".")[0] != action.partition(".")[0] for entity in entities
        ):
            return {}
        allowed.setdefault(action, set()).update(entities)
    return allowed


def literal_entities(value: Any) -> list[str]:
    """Extract valid literal references without modifying templates or arbitrary data."""
    candidates = [value] if isinstance(value, str) else value if isinstance(value, list) else []
    return [
        entity
        for item in candidates
        if isinstance(item, str) and "{{" not in item and "{%" not in item
        for part in item.split(",")
        if valid_entity_id(entity := part.strip().lower())
    ]


def extract_entity_ids(config: Any) -> list[str]:
    """Walk nested Home Assistant config and extract literal entity_id values."""
    found: dict[str, None] = {}

    def visit(value: Any) -> None:
        if isinstance(value, dict):
            for key, child in value.items():
                if key == "entity_id":
                    for entity_id in literal_entities(child):
                        found.setdefault(entity_id, None)
                else:
                    visit(child)
        elif isinstance(value, list):
            for child in value:
                visit(child)

    visit(config)
    return list(found)


def merge_entity_ids(discovered: list[str], explicit: list[str] | None) -> list[str]:
    """Merge discovered entities and explicit hints in deterministic order."""
    return list(dict.fromkeys([*discovered, *(explicit or [])]))


def _friendly(value: str) -> str:
    return value.rsplit(".", 1)[-1].replace("_", " ").title()


def summarize_sequence(sequence: list[dict[str, Any]]) -> str:
    """Create a non-rendering, non-sensitive action summary."""
    if len(sequence) != 1:
        return f"Run {len(sequence)} actions"
    action = sequence[0]
    service = action.get("action") or action.get("service")
    if not isinstance(service, str):
        return "Run deferred action"
    target = action.get("target") if isinstance(action.get("target"), dict) else {}
    entity = target.get("entity_id")
    if isinstance(entity, list):
        entity = entity[0] if len(entity) == 1 else None
    label = _friendly(entity) if isinstance(entity, str) else "target"
    operation = service.rsplit(".", 1)[-1]
    device_verbs = {
        "valve.open_valve": "Open",
        "valve.close_valve": "Close",
        "cover.open_cover": "Open",
        "cover.close_cover": "Close",
        "vacuum.start": "Start",
        "vacuum.stop": "Stop",
    }
    if service in device_verbs:
        return f"{device_verbs[service]} {label}"
    verbs = {
        "turn_on": "Turn on",
        "turn_off": "Turn off",
        "toggle": "Toggle",
        "lock": "Lock",
        "unlock": "Unlock",
        "media_play": "Play",
        "media_pause": "Pause",
    }
    if operation in verbs:
        return f"{verbs[operation]} {label}"
    if service.startswith("script."):
        return f"Run script {_friendly(service)}"
    return f"Run {_friendly(service)}"

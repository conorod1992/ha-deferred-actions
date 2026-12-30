"""Versioned, atomic storage for Deferred Actions."""

from __future__ import annotations

import json
import logging
import math
import os
from collections import Counter
from copy import deepcopy
from datetime import UTC, datetime
from itertools import count
from pathlib import Path
from typing import Any
from uuid import uuid4

from homeassistant.core import CoreState, HomeAssistant
from homeassistant.exceptions import ConfigEntryNotReady
from homeassistant.helpers.storage import Store

from .const import STORAGE_KEY, STORAGE_MINOR_VERSION, STORAGE_VERSION
from .models import DeferredActionsError, DeferredJob, StorageError, validate_json
from .tasks import async_wait_for_task

_LOGGER = logging.getLogger(__name__)


def _unique_fields(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    """Reject duplicate fields, especially a second jobs array hiding the first."""
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("Duplicate object field in Deferred Actions storage")
    return result


def _finite_number(value: str) -> float:
    number = float(value)
    if not math.isfinite(number):
        raise ValueError("Non-finite number in Deferred Actions storage")
    return number


def _backup_queue(path: Path, minor: int, original: bytes) -> None:
    """Keep distinct pre-upgrade snapshots, including after a downgrade."""
    prefix = f"{path.name}.v{STORAGE_VERSION}.{minor}"
    first = path.with_name(f"{prefix}.bak")
    # A setup retry after a failed migration need not create another copy.
    for existing in (first, *path.parent.glob(f"{prefix}.*.bak")):
        try:
            if (
                not existing.is_symlink()
                and existing.is_file()
                and existing.stat().st_size == len(original)
                and existing.read_bytes() == original
            ):
                return
        except OSError:
            # An inaccessible old backup cannot prove a match. Keep it
            # untouched and require a new private copy before migration.
            continue
    stamp = datetime.now(UTC).strftime("%Y%m%dT%H%M%S%fZ")
    for index in count():
        backup = first if not index else path.with_name(f"{prefix}.{stamp}-{index}.bak")
        try:
            fd = os.open(backup, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        except FileExistsError:
            continue
        try:
            with os.fdopen(fd, "wb") as stream:
                stream.write(original)
                stream.flush()
                os.fsync(stream.fileno())
        except OSError:
            # Only this attempt owns this exclusive file. Never reuse an
            # incomplete backup or one whose flush failed on the next boot.
            backup.unlink(missing_ok=True)
            raise
        return


def _read_queue(path: Path, *, initial: bool = True) -> dict[str, Any]:
    """Read the HA envelope before a migration can write or discard anything.

    Store.async_load may turn corrupt or empty files into a first install, or
    return startup cache data. Only a genuinely absent file is an empty queue.
    """
    try:
        original = path.read_bytes()
    except FileNotFoundError:
        return {"schema_version": STORAGE_VERSION, "jobs": []}
    envelope = json.loads(
        original,
        object_pairs_hook=_unique_fields,
        parse_float=_finite_number,
        parse_constant=_finite_number,
    )
    if not isinstance(envelope, dict) or envelope.get("key") != STORAGE_KEY:
        raise ValueError("Invalid Deferred Actions storage envelope")
    minor = envelope.get("minor_version", 1)
    if (
        type(envelope.get("version")) is not int
        or envelope.get("version") != STORAGE_VERSION
        or type(minor) is not int
        or not 1 <= minor <= STORAGE_MINOR_VERSION
    ):
        raise ValueError("Unsupported Deferred Actions storage version")
    raw = envelope.get("data")
    if (
        not isinstance(raw, dict)
        or type(raw.get("schema_version", 1)) is not int
        or raw.get("schema_version", 1) != STORAGE_VERSION
        or not isinstance(raw.get("jobs"), list)
    ):
        raise ValueError("Invalid Deferred Actions queue")
    if initial:
        # Even quarantined rows have to survive subsequent HA Store writes.
        validate_json(raw)
    if initial and minor < STORAGE_MINOR_VERSION:
        raw["_upgrade"] = True
        # Keep the original contents, including quarantined records, before
        # converting older rows. Never replace a previous upgrade backup.
        _backup_queue(path, minor, original)
    return raw


def _verify_queue(path: Path, snapshot: dict[str, Any]) -> bool:
    """Compare the complete generated snapshot off the event loop."""
    # Comparing Python mappings would silently equate True with 1 and
    # integers with floats. Compare JSON types too, ignoring object order.
    saved = _read_queue(path, initial=False)
    return json.dumps(saved, sort_keys=True, ensure_ascii=False) == json.dumps(
        snapshot, sort_keys=True, ensure_ascii=False
    )


class DeferredActionsStorage:
    """Read a validated HA envelope and use HA Store for atomic writes."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass
        self._store: Store[dict[str, Any]] = Store(
            hass,
            STORAGE_VERSION,
            STORAGE_KEY,
            minor_version=STORAGE_MINOR_VERSION,
            atomic_writes=True,
            private=True,
        )
        self._quarantined_records: list[Any] = []
        self._loaded = False

    async def async_load(self) -> tuple[dict[str, DeferredJob], list[dict[str, Any]]]:
        """Load valid jobs, retaining every rejected record for recovery."""
        self._loaded = False
        try:
            raw = await self._hass.async_add_executor_job(_read_queue, Path(self._store.path))
        except (OSError, ValueError, RecursionError) as err:
            raise ConfigEntryNotReady(f"Cannot safely read {STORAGE_KEY}: {err}") from err
        jobs: dict[str, DeferredJob] = {}
        invalid: list[dict[str, Any]] = []
        records = raw["jobs"]
        ids = Counter(
            record["id"]
            for record in records
            if isinstance(record, dict) and isinstance(record.get("id"), str)
        )
        self._quarantined_records = []
        for record in records:
            try:
                job = DeferredJob.from_storage(record)
                if ids[job.id] != 1:
                    raise ValueError("Duplicate stored job ID")
                jobs[job.id] = job
            except (DeferredActionsError, KeyError, TypeError, ValueError, OverflowError) as err:
                _LOGGER.warning("Quarantined an invalid deferred action (%s)", type(err).__name__)
                self._quarantined_records.append(deepcopy(record))
                raw_record_id = record.get("id") if isinstance(record, dict) else None
                record_id = (
                    str(raw_record_id)[:100] if isinstance(raw_record_id, (int, str)) else None
                )
                reason = "invalid_record"
                if isinstance(raw_record_id, str) and ids[raw_record_id] > 1:
                    reason = "duplicate_id"
                elif isinstance(err, DeferredActionsError):
                    reason = err.code
                invalid.append({"error": reason, "record_id": record_id})
        self._loaded = True
        if raw.get("_upgrade"):
            try:
                await self.async_save(jobs)
            except StorageError as err:
                self._loaded = False
                raise ConfigEntryNotReady("Could not save upgraded queue") from err
        return jobs, invalid

    def _data(self, jobs: dict[str, DeferredJob]) -> dict[str, Any]:
        """Build a snapshot without dropping quarantined raw records."""
        if not self._loaded:
            raise RuntimeError("Cannot write an uninitialized Deferred Actions store")
        return {
            "schema_version": STORAGE_VERSION,
            "jobs": [
                *(j.to_storage() for j in jobs.values()),
                *deepcopy(self._quarantined_records),
            ],
        }

    async def async_save(self, jobs: dict[str, DeferredJob]) -> None:
        """Confirm even writes that HA logs and silently drops on older versions."""
        if self._hass.state is CoreState.stopping:
            # Store defers writes during shutdown. Leave the durable executing
            # marker for recovery instead of claiming synchronous success.
            raise StorageError("Home Assistant is stopping")
        snapshot = self._data(jobs)
        snapshot["generation"] = uuid4().hex
        write = self._hass.async_create_task(
            self._store.async_save(snapshot), "Write deferred queue"
        )
        try:
            await async_wait_for_task(write)
            verified = await self._hass.async_add_executor_job(
                _verify_queue, Path(self._store.path), snapshot
            )
        except Exception as err:
            raise StorageError("Could not save the Deferred Actions queue") from err
        if not verified:
            raise StorageError("Deferred Actions write could not be verified")

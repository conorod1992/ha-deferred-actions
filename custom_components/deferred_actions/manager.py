"""Persistent scheduler and job operations for Deferred Actions."""

from __future__ import annotations

import asyncio
import logging
from collections import Counter
from collections.abc import Awaitable, Callable
from copy import deepcopy
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any
from uuid import uuid4

from homeassistant.auth.models import User
from homeassistant.config_entries import SIGNAL_CONFIG_ENTRY_CHANGED, ConfigEntryState
from homeassistant.core import Context, CoreState, HomeAssistant, callback
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.dispatcher import async_dispatcher_connect, async_dispatcher_send
from homeassistant.helpers.event import (
    async_call_later,
    async_track_point_in_utc_time,
)
from homeassistant.util import dt as dt_util

from .access import (
    async_check_execution,
    attribution,
    check_safe_permissions,
    needs_review,
    restrict_conflict_mode,
    validate_safe_config,
)
from .const import (
    CONDITION_CANCEL,
    CONDITION_FAIL,
    CONDITION_FAILURE_MODES,
    CONF_DEFAULT_CONFLICT_MODE,
    CONF_HISTORY_ENABLED,
    CONF_HISTORY_RETENTION_DAYS,
    CONF_LOGBOOK_NAMES,
    CONF_MAX_HISTORY_RECORDS,
    CONF_OVERDUE_GRACE_MINUTES,
    CONF_OVERDUE_POLICY,
    CONF_READY_TIMEOUT,
    CONFLICT_CANCEL,
    CONFLICT_KEEP_ALL,
    CONFLICT_MODES,
    CONFLICT_REJECT,
    CONFLICT_REPLACE,
    DEFAULT_OPTIONS,
    DOMAIN,
    EVENT_PREFIX,
    HISTORY_STATUSES,
    OVERDUE_EXECUTE,
    OVERDUE_GRACE,
    OVERDUE_POLICIES,
    SIGNAL_PANEL,
    SIGNAL_UPDATE,
)
from .executor import (
    ScriptAborted,
    active_script,
    async_conditions_pass,
    async_execute_job,
    async_validate_conditions,
    async_validate_sequence,
    dispatched_shutdown,
)
from .models import (
    AmbiguousJobError,
    BulkConfirmationError,
    ConflictError,
    DeferredJob,
    ExecutionFailedError,
    InvalidConditionError,
    InvalidStatusError,
    InvalidTimeError,
    JobNotFoundError,
    JobSelector,
    JobStatus,
    ManagerUnavailableError,
    RevisionConflictError,
    StorageError,
    UnsafeActionError,
    ensure_utc,
    extract_entity_ids,
    local_isoformat,
    merge_entity_ids,
    normalize_entity_ids,
    utc_now,
    validate_json,
)
from .run_for import OFF_CONFIRMATION_SECONDS, RECOVERY_DISPATCH_SECONDS, async_confirm_off
from .storage import DeferredActionsStorage
from .targets import async_watch_targets, blocking_targets, inspect_targets
from .tasks import async_wait_for_task, execution_ancestors, mark_execution

_LOGGER = logging.getLogger(__name__)


@dataclass(slots=True)
class _PreparedCreate:
    """Validated create data reserved for a later atomic commit."""

    job: DeferredJob
    conflict_mode: str
    reservation_token: str | None = None


class _WindowClosed(Exception):
    """The durable claim or HA validation took longer than the allowed window."""

    def __init__(self, status: JobStatus, reason: str) -> None:
        super().__init__(reason)
        self.status = status


@dataclass(slots=True)
class _ReadinessWait:
    revision: int
    started: datetime
    deadline: datetime
    unsubscribe: Callable[[], None]
    recheck: bool = False


class DeferredActionsManager:
    """Own storage, scheduling, execution and all queue mutations."""

    def __init__(self, hass: HomeAssistant, options: dict[str, Any]) -> None:
        self.hass = hass
        self.options = {**DEFAULT_OPTIONS, **options}
        self.jobs: dict[str, DeferredJob] = {}
        self.invalid_records: list[dict[str, Any]] = []
        self._storage = DeferredActionsStorage(hass)
        self._lock = asyncio.Lock()
        self._snapshot_id = uuid4().hex
        self._cancel_next: Callable[[], None] | None = None
        self._listeners: set[Callable[[dict[str, Any]], None]] = set()
        self._execution_tasks: set[asyncio.Task[Any]] = set()
        self._running: dict[str, asyncio.Task] = {}
        self._stop_requests: set[asyncio.Task] = set()
        self._confirming_recovery: set[asyncio.Task] = set()
        self._shutdown = False
        self._create_reservations: dict[str, str] = {}
        self._start_intents: dict[str, DeferredJob] = {}
        self._unloaded = False
        self._handed_off = False
        self._loaded = False
        self._active = False
        self._interrupted: set[str] = set()
        self._startup_pending: dict[str, int] = {}
        # async_at_started also invokes us immediately on a running HA reload.
        self._cold_start = hass.state in (CoreState.not_running, CoreState.starting)
        self._readiness: dict[str, _ReadinessWait] = {}
        self._activated_at = utc_now()
        self._review_required = False
        self._retry_delay = 0
        self._storage_issue = False
        self._retry_at = 0.0
        self._unpublished: dict[str, str] = {}

    @property
    def scheduler_active(self) -> bool:
        return self._cancel_next is not None

    @property
    def available(self) -> bool:
        return self._loaded and not self._unloaded

    async def async_initialize(self) -> None:
        """Load storage only. Setup may still fail and HA may still be starting."""
        self.jobs, self.invalid_records = await self._storage.async_load()
        self._loaded = True
        self._review_legacy_jobs()
        if self.invalid_records:
            ir.async_create_issue(
                self.hass,
                DOMAIN,
                "invalid_records",
                is_fixable=False,
                severity=ir.IssueSeverity.WARNING,
                translation_key="invalid_records",
                translation_placeholders={"count": str(len(self.invalid_records))},
            )
        else:
            ir.async_delete_issue(self.hass, DOMAIN, "invalid_records")
        self._interrupted = {
            job.id for job in self.jobs.values() if job.status == JobStatus.EXECUTING
        }
        try:
            await self.async_cleanup_history()
        except StorageError:
            # The normal retry timer will be armed once HA has started.
            pass

    @callback
    def async_activate(self, _hass: HomeAssistant) -> None:
        """Arm timers only after successful setup and HOMEASSISTANT_STARTED."""
        if self._active or self._unloaded:
            return
        self._active = True
        now = utc_now()
        self._activated_at = now
        self._startup_pending = {
            job.id: job.revision
            for job in self.jobs.values()
            if job.status == JobStatus.PENDING and job.execute_at <= now
        }
        self._async_reschedule_locked()

    async def async_shutdown(self) -> None:
        """Interrupt work before HA switches Store to deferred shutdown writes."""
        self._shutdown = True
        if not await self.async_unload():
            _LOGGER.warning(
                "Deferred Actions could not finish shutdown. Recovery will check pending claims"
            )

    async def async_unload(self, *, flush: bool = True) -> bool:
        """Stop callbacks and flush storage."""
        try:
            return await self._async_unload(flush)
        except BaseException:
            async with self._lock:
                if not self._shutdown and not self._handed_off:
                    self._unloaded = False
                    self._async_reschedule_locked()
            raise

    async def _async_unload(self, flush: bool) -> bool:
        async with self._lock:
            self._unloaded = True
            if self._cancel_next:
                self._cancel_next()
                self._cancel_next = None
            for wait in self._readiness.values():
                wait.unsubscribe()
            self._readiness.clear()
            # A nested script or dynamic service can reload us indirectly.
            # Waiting for its owner here would make the reload wait on itself.
            ancestors = self._execution_tasks & execution_ancestors()
            finishing = set()
            if self._shutdown:
                # HA may start its shutdown jobs before the initiating service
                # returns. Only let the initiating final request finish. A
                # successful service return and a durable write are still required.
                for key, task in self._running.items():
                    if (
                        task in ancestors
                        and key in self.jobs
                        and dispatched_shutdown(self.jobs[key])
                    ):
                        finishing.add(task)
                ancestors.clear()
            tasks = self._execution_tasks - ancestors
            # Cancelling a start may initiate a shielded turn-off, followed
            # by state confirmation and a final journal write.
            drain_seconds = (
                RECOVERY_DISPATCH_SECONDS + OFF_CONFIRMATION_SECONDS + 2
                if self._start_intents
                else 10
            )
        # A recovered turn-off already dispatched has no script steps left.
        # Drain its bounded state check, without shielding an explicit Stop.
        for task in tasks - finishing - self._confirming_recovery:
            if not task.cancelling():
                task.cancel()
        if finishing:
            _, unfinished = await asyncio.wait(finishing, timeout=2)
            for task in unfinished:
                if not task.cancelling():
                    task.cancel()
        if tasks:
            _, pending = await asyncio.wait(tasks, timeout=drain_seconds)
            if pending:
                _LOGGER.warning(
                    "%s deferred action execution task(s) did not stop during unload",
                    len(pending),
                )
                async with self._lock:
                    self._unloaded = self._shutdown
                    self._async_reschedule_locked()
                return False
        async with self._lock:
            # All normal writes are immediate. Only a failed write needs flushing.
            if (
                flush
                and self._loaded
                and self._retry_delay
                and self.hass.state is not CoreState.stopping
            ):
                try:
                    await self._save_and_schedule_locked(retry=True)
                except (StorageError, OSError):
                    self._unloaded = self._shutdown
                    self._async_reschedule_locked()
                    return False
            if ancestors:
                # The replacement manager recovers the durable executing marker.
                # Never cancel HA's own reload while it holds the entry lock.
                self._handed_off = True
                self._stop_after_reload(ancestors)
            self._listeners.clear()
        return True

    @callback
    def _stop_after_reload(self, ancestors: set[asyncio.Task]) -> None:
        """Stop the old scripts before HA advances to their next action."""

        script_ref = active_script.get()

        @callback
        def stop() -> None:
            if script_ref and (script := script_ref()) and script.is_running:
                self.hass.async_create_task(
                    script.async_stop(), "Stop reloading deferred script", eager_start=True
                )
            for task in ancestors:
                if not task.done() and not task.cancelling():
                    task.cancel()

        @callback
        def on_update(_change, entry):
            if entry.domain == DOMAIN and entry.state is ConfigEntryState.LOADED:
                stop()

        def finished(_task):
            unsubscribe()
            stop()  # Also cover removal and failed setup.

        unsubscribe = async_dispatcher_connect(self.hass, SIGNAL_CONFIG_ENTRY_CHANGED, on_update)
        asyncio.current_task().add_done_callback(finished)

    def update_options(self, options: dict[str, Any]) -> None:
        previous = self.options
        self.options = {**DEFAULT_OPTIONS, **options}
        # A previously armed deadline can now be too early (busy loop) or
        # too late. Re-evaluate the pending jobs under the normal queue lock.
        timing_changed = any(
            previous[key] != self.options[key]
            for key in (CONF_READY_TIMEOUT, CONF_OVERDUE_POLICY, CONF_OVERDUE_GRACE_MINUTES)
        )
        if timing_changed and self._readiness:
            for wait in self._readiness.values():
                wait.recheck = True
            self._async_timer(utc_now())
        if (
            timing_changed
            or previous[CONF_DEFAULT_CONFLICT_MODE] != self.options[CONF_DEFAULT_CONFLICT_MODE]
        ):
            # Effective policies are part of every public row, but changing
            # their defaults does not increment the stored job revisions.
            self._snapshot_id = uuid4().hex
            self._push({"event": "queue_reloaded"})

    @callback
    def async_subscribe(self, listener: Callable[[dict[str, Any]], None]) -> Callable[[], None]:
        self._listeners.add(listener)
        return lambda: self._listeners.discard(listener)

    def _review_legacy_jobs(self) -> None:
        required = any(
            needs_review(job) and job.status in {JobStatus.PENDING, JobStatus.PAUSED}
            for job in self.jobs.values()
        )
        if required == self._review_required:
            return
        self._review_required = required
        if required:
            ir.async_create_issue(
                self.hass,
                DOMAIN,
                "review_legacy",
                is_fixable=False,
                severity=ir.IssueSeverity.WARNING,
                translation_key="review_legacy",
            )
        else:
            ir.async_delete_issue(self.hass, DOMAIN, "review_legacy")

    def _public(self, job: DeferredJob) -> dict[str, Any]:
        local_tz = dt_util.get_time_zone(self.hass.config.time_zone) or dt_util.UTC
        data = job.public_dict(local_tz)
        data["needs_review"] = needs_review(job)
        data["waiting_for_targets"] = job.id in self._readiness
        policy, grace = self._effective_overdue(job)
        data["effective_overdue_policy"] = policy
        data["effective_overdue_grace_minutes"] = grace.total_seconds() / 60
        return data

    def _event_data(self, job: DeferredJob) -> dict[str, Any]:
        data = {
            "job_id": job.id,
            "revision": job.revision,
            "name": job.name,
            "status": job.status.value,
            "execute_at": job.execute_at.isoformat(),
            "source": job.source,
            "job_key": job.job_key,
        }
        if self.options[CONF_LOGBOOK_NAMES]:
            data["logbook_show_name"] = True
        if job.last_error:
            data["error"] = job.last_error
        if job.terminal_reason:
            data["reason"] = job.terminal_reason
        return data

    @callback
    def _notify(self, event: str, job: DeferredJob | None = None, **data: Any) -> None:
        payload = {"event": event, **data}
        if job:
            payload["job"] = self._public(job)
        self._push(payload)
        try:
            async_dispatcher_send(self.hass, SIGNAL_UPDATE)
        except Exception:
            _LOGGER.exception("Deferred Actions dispatcher failed handling %s", event)
        if job and event.startswith("job_"):
            try:
                self.hass.bus.async_fire(
                    EVENT_PREFIX + event.removeprefix("job_"), self._event_data(job)
                )
            except Exception:
                _LOGGER.exception("Deferred Actions event bus failed handling %s", event)
        summary_event = {"event": "queue_summary", "summary": self.summary()}
        self._push(summary_event)

    @callback
    def _push(self, payload: dict[str, Any]) -> None:
        # Panel subscriptions live as long as their WebSocket, including
        # integration reloads. A failed observer cannot roll back a commit.
        try:
            async_dispatcher_send(self.hass, SIGNAL_PANEL, payload)
        except Exception:
            _LOGGER.exception("Deferred Actions panel update failed")
        for listener in tuple(self._listeners):
            try:
                listener(payload)
            except Exception:
                self._listeners.discard(listener)
                _LOGGER.exception("Removed a failed Deferred Actions subscription")

    @callback
    def _storage_health_changed(self) -> None:
        # Sensor state is derived from the queue. Read it only once any
        # optimistic mutation has been rolled back by the calling operation.
        if self._unloaded:
            return
        try:
            async_dispatcher_send(self.hass, SIGNAL_UPDATE)
        except Exception:
            _LOGGER.exception("Could not update Deferred Actions storage health")
        self._push({"event": "storage_health", "storage_healthy": not self._retry_delay})

    async def _save_and_schedule_locked(self, *, retry: bool = False) -> None:
        """Serialize verified writes under the manager lock and pause on failure."""
        if self._handed_off:
            raise ManagerUnavailableError("The replacement manager owns the queue")
        if self._retry_delay and not retry:
            raise StorageError("Deferred Actions is waiting for storage to recover")
        try:
            await self._storage.async_save(self._start_intents | self.jobs)
        except asyncio.CancelledError:
            # An executor write can outlive cancellation. Reconcile the caller's
            # rollback before allowing another claim or side effect.
            if not self._retry_delay:
                self.hass.loop.call_soon(self._storage_health_changed)
            self._retry_delay = 1
            self._retry_at = self.hass.loop.time() + 1
            self._async_reschedule_locked()
            raise
        except (StorageError, OSError):
            if self.hass.state is not CoreState.stopping:
                if not self._retry_delay:
                    self.hass.loop.call_soon(self._storage_health_changed)
                if not self._storage_issue:
                    self._storage_issue = True
                    _LOGGER.exception("Pausing Deferred Actions until storage recovers")
                    ir.async_create_issue(
                        self.hass,
                        DOMAIN,
                        "storage_unavailable",
                        is_fixable=False,
                        severity=ir.IssueSeverity.CRITICAL,
                        translation_key="storage_unavailable",
                    )
                self._retry_delay = min(300, self._retry_delay * 2 or 5)
                self._retry_at = self.hass.loop.time() + self._retry_delay
                self._async_reschedule_locked()
            raise
        self._snapshot_id = uuid4().hex
        if self._review_required:
            self._review_legacy_jobs()
        if self._retry_delay:
            self._retry_delay = 0
            self._storage_issue = False
            self._storage_health_changed()
            ir.async_delete_issue(self.hass, DOMAIN, "storage_unavailable")
            # Executed actions must never be attempted again to fix a failed
            # completion write. Only retry their snapshot and publication.
            for job_id, event in self._unpublished.items():
                self._notify(event, self.jobs[job_id])
            self._unpublished.clear()
        self._async_reschedule_locked()

    async def _async_retry_storage(self, _now: datetime) -> None:
        async with self._lock:
            if self._unloaded or not self._retry_delay:
                return
            try:
                await self._save_and_schedule_locked(retry=True)
            except (StorageError, OSError):
                # The single retry timer is already armed with a longer delay.
                return

    async def _durable_save_with_rollback_locked(self, snapshots: dict[str, DeferredJob]) -> None:
        """Persist queue state, restoring existing records if persistence fails."""
        try:
            # Authorization or action validation may have yielded while this
            # entry was being replaced. The new manager now owns the file.
            if not self.available:
                raise ManagerUnavailableError("Deferred Actions is reloading")
            await self._save_and_schedule_locked()
        except BaseException:
            self.jobs.update(snapshots)
            self._async_reschedule_locked()
            raise

    @callback
    def _async_reschedule_locked(self) -> None:
        if self._cancel_next:
            self._cancel_next()
            self._cancel_next = None
        if not self._active or self._unloaded or self.hass.state is CoreState.stopping:
            return
        if self._retry_delay:
            self._cancel_next = async_call_later(
                self.hass, max(0, self._retry_at - self.hass.loop.time()), self._async_retry_storage
            )
            return
        for key, revision in list(self._startup_pending.items()):
            job = self.jobs.get(key)
            if job is not None and job.status == JobStatus.PENDING:
                if job.revision == revision:
                    continue
                # Editing an overdue job must not turn it into a live timer.
                # Re-evaluate the edited targets and window, keeping the cap
                # anchored to activation. A future reschedule ends the wait.
                if job.execute_at <= utc_now():
                    self._startup_pending[key] = job.revision
                    continue
            self._startup_pending.pop(key)
        # Live timers can wait too. Track their listeners independently of
        # startup provenance, including edits that change the target set.
        for key, wait in list(self._readiness.items()):
            job = self.jobs.get(key)
            if job is not None and job.status == JobStatus.PENDING:
                if job.revision == wait.revision:
                    continue
                if job.execute_at <= utc_now():
                    wait.recheck = True
                    continue
            self._readiness.pop(key).unsubscribe()
        wake_times = [
            wait.deadline
            if (wait := self._readiness.get(j.id)) and not wait.recheck
            else j.execute_at
            for j in self.jobs.values()
            if j.status == JobStatus.PENDING
        ]
        wake_times.extend(
            j.valid_until
            for j in self.jobs.values()
            if j.status in {JobStatus.PENDING, JobStatus.PAUSED} and j.valid_until
        )
        if self._interrupted:
            wake_times.append(utc_now())
        if not wake_times:
            return
        due = min(wake_times)
        self._cancel_next = async_track_point_in_utc_time(self.hass, self._async_timer, due)

    @callback
    def _async_timer(self, _scheduled: datetime) -> None:
        """Never hold up startup or use a timer's nominal deadline as wall time."""
        if not self._active or self._unloaded:
            return
        task = self.hass.async_create_background_task(
            self._async_process_timer(), "Deferred Actions timer", eager_start=False
        )
        self._execution_tasks.add(task)
        task.add_done_callback(self._execution_tasks.discard)

    async def _async_process_timer(self) -> None:
        try:
            await self._async_due_callback(utc_now())
        except (StorageError, OSError):
            # The failed commit already reported the outage and scheduled a retry.
            return

    def _in_window(self, job: DeferredJob, now: datetime, *, live: bool = False) -> bool:
        """Allow two seconds of callback jitter only on a live timer."""
        policy, grace = self._effective_overdue(job)
        late = now - job.execute_at
        return (
            late <= timedelta(seconds=2 if live else 0)
            or policy == OVERDUE_EXECUTE
            or (policy == OVERDUE_GRACE and late <= grace)
        )

    @staticmethod
    def _miss(job: DeferredJob, now: datetime, reason: str) -> None:
        job.status = JobStatus.MISSED
        job.completed_at = job.modified_at = now
        job.last_error = None
        job.terminal_reason = reason
        job.revision += 1

    def _wait_for_targets(self, job: DeferredJob, now: datetime) -> bool:
        """Bound each wait once, even across edits and repeated state changes."""
        existing = self._readiness.get(job.id)
        recovered = job.id in self._startup_pending
        started = existing.started if existing else self._activated_at if recovered else now
        timeout = self.options[CONF_READY_TIMEOUT]
        deadline = started + timedelta(seconds=timeout)
        settle_until = self._activated_at + timedelta(seconds=min(timeout, 60))
        # An optional wait for *additional* targets must fit in full, with
        # dispatch headroom. Otherwise keep the normal first-step decision.
        reserve = timedelta(seconds=2)
        settle = (
            self._cold_start
            and now < settle_until
            and job.linkage.get("phase") != "recovering"
            and (not job.valid_until or job.valid_until > settle_until + reserve)
        )
        policy, grace = self._effective_overdue(job)
        # Compare durations first. A valid timedelta can extend beyond year
        # 9999, even though the readiness wait itself is at most ten minutes.
        if policy != OVERDUE_EXECUTE:
            window = grace if policy == OVERDUE_GRACE else timedelta()
            if not recovered:
                window = max(window, timedelta(seconds=2))
            settle = settle and window > settle_until + reserve - job.execute_at
            if window < deadline - job.execute_at:
                deadline = job.execute_at + window + timedelta(microseconds=1)
        if job.valid_until:
            deadline = min(deadline, job.valid_until)
        if now >= deadline:
            return False
        if existing and not existing.recheck and now < existing.deadline:
            return True
        try:
            targets = blocking_targets(
                self.hass,
                job.sequence,
                independent=job.linkage.get("phase") == "recovering" or job.combined_end,
            )
            if targets is None and settle:
                # Only widen the check during boot. A wholly blocked first
                # step retains its own timeout, even across the boot boundary.
                pending = inspect_targets(self.hass, job.sequence, startup=True)
                if pending.missing or pending.unresolved or pending.missing_services:
                    targets = pending
                    deadline = min(deadline, settle_until)
        except (ValueError, KeyError, TypeError):
            # Invalid legacy input will be reported by the normal executor.
            return False
        if targets is None:
            return False

        @callback
        def recheck() -> None:
            wait = self._readiness.get(job.id)
            if wait and not wait.recheck:
                wait.recheck = True
                if not self._retry_delay:
                    self._async_timer(utc_now())

        if existing:
            existing.unsubscribe()
        unsubscribe = async_watch_targets(self.hass, targets, recheck)
        self._readiness[job.id] = _ReadinessWait(job.revision, started, deadline, unsubscribe)
        if not existing:
            self._snapshot_id = uuid4().hex
            self._push({"event": "job_waiting", "job": self._public(job)})
        return True

    async def _async_due_callback(self, now: datetime) -> None:
        """Apply one expiry and overdue policy to wake, reload and live timers."""
        due: list[tuple[DeferredJob, bool]] = []
        events: list[tuple[str, DeferredJob]] = []
        async with self._lock:
            if not self._active or self._unloaded or self._retry_delay:
                return
            now = max(now, utc_now())
            snapshots: dict[str, DeferredJob] = {}
            for job in self.jobs.values():
                if job.id in self._interrupted and job.status == JobStatus.EXECUTING:
                    snapshots[job.id] = deepcopy(job)
                    if job.linkage.pop("phase", None) == "starting":
                        recovery = job.linkage.pop("recovery", [])
                        if recovery:
                            # Only the precomputed, literal turn-off subset is safe
                            # to recover. Never replay a custom script on restart.
                            job.sequence = recovery
                            job.target_entities = extract_entity_ids(recovery)
                            job.explicit_target_entities = []
                            job.linkage["phase"] = "recovering"
                            job.status = JobStatus.PENDING
                            job.execute_at = job.modified_at = now
                            job.overdue_policy = OVERDUE_EXECUTE
                            job.revision += 1
                            self._startup_pending[job.id] = job.revision
                            events.append(("job_updated", job))
                            continue
                        job.last_error = "Interrupted run_for start. Check the target before running the end action manually"
                    else:
                        job.last_error = "Execution was interrupted by a Home Assistant restart or integration reload"
                    job.status = JobStatus.FAILED
                    job.completed_at = job.modified_at = now
                    job.terminal_reason = None
                    job.revision += 1
                    events.append(("job_failed", job))
                elif (
                    job.status in {JobStatus.PENDING, JobStatus.PAUSED}
                    and job.valid_until
                    and job.valid_until <= now
                ):
                    snapshots[job.id] = deepcopy(job)
                    self._expire_locked(job, now)
                    events.append(("job_expired", job))
                elif job.status == JobStatus.PENDING and job.execute_at <= now:
                    recovered = self._startup_pending.get(job.id) == job.revision
                    in_window = self._in_window(job, now, live=not recovered)
                    if in_window and self._wait_for_targets(job, now):
                        continue
                    snapshots[job.id] = deepcopy(job)
                    if not in_window:
                        self._miss(job, now, "Execution time passed outside the allowed window")
                        events.append(("job_missed", job))
                        continue
                    job.status = JobStatus.EXECUTING
                    job.modified_at = now
                    job.revision += 1
                    due.append((job, recovered))
            if snapshots:
                await self._durable_save_with_rollback_locked(snapshots)
            self._interrupted.clear()
            self._async_reschedule_locked()
            tasks = [self._start_locked(job, live=not recovered) for job, recovered in due]
            for event, job in events:
                self._notify(event, job)
        results = await asyncio.gather(
            *(asyncio.shield(task) for task in tasks), return_exceptions=True
        )
        for result in results:
            if isinstance(result, Exception) and not isinstance(result, (StorageError, OSError)):
                _LOGGER.error("Deferred execution failed outside the script", exc_info=result)

    def _start_locked(
        self, job: DeferredJob, *, manual: bool = False, live: bool = False
    ) -> asyncio.Task:
        """Own the script before exposing the durable claim to another caller."""
        task = self.hass.async_create_background_task(
            self._async_finish_execution(job, job.revision, manual=manual, live=live),
            f"Deferred action execution: {job.id}",
            eager_start=True,
        )
        self._running[job.id] = task
        self._execution_tasks.add(task)

        @callback
        def finished(done: asyncio.Task) -> None:
            self._execution_tasks.discard(done)
            self._stop_requests.discard(done)
            if self._running.get(job.id) is done:
                del self._running[job.id]

        task.add_done_callback(finished)
        return task

    async def async_stop(self, job_id: str | JobSelector) -> dict[str, Any]:
        """Stop remaining steps. Effects already dispatched cannot be undone."""
        async with self._lock:
            job = self.resolve(job_id=job_id)
            task = self._running.get(job.id)
            if job.status != JobStatus.EXECUTING or task is None:
                raise InvalidStatusError("Only a running job can be stopped")
            if not task.cancelling():
                self._stop_requests.add(task)
                task.cancel()
        _, pending = await asyncio.wait({task}, timeout=10)
        if pending:
            raise InvalidStatusError("Stop was requested but execution has not ended")
        if not task.cancelled():
            return task.result()
        if job.status == JobStatus.EXECUTING:
            raise InvalidStatusError("Execution has not finished stopping")
        return self._public(job)

    async def async_run_owned(
        self, work: Awaitable[Any] | Callable[[], Awaitable[Any]], name: str
    ) -> Any:
        """Atomically register manager-owned action work or reject it before execution."""
        async with self._lock:
            if self._unloaded:
                if not callable(work):
                    close = getattr(work, "close", None)
                    if close is not None:
                        close()
                raise ManagerUnavailableError("Deferred Actions is unloading")
            awaitable = work() if callable(work) else work
            try:
                task = self.hass.async_create_background_task(awaitable, name, eager_start=False)
            except BaseException:
                close = getattr(awaitable, "close", None)
                if close is not None:
                    close()
                raise
            self._execution_tasks.add(task)
            task.add_done_callback(self._execution_tasks.discard)
        return await async_wait_for_task(task, interrupt=True)

    async def _async_confirm_recovery(self, job: DeferredJob) -> bool:
        task = asyncio.current_task()
        assert task is not None
        self._confirming_recovery.add(task)
        try:
            return await async_confirm_off(self.hass, job.sequence)
        finally:
            self._confirming_recovery.discard(task)

    async def _async_finish_execution(
        self, job: DeferredJob, revision: int, *, manual: bool, live: bool
    ) -> dict[str, Any]:
        mark_execution()

        def check_window() -> None:
            now = utc_now()
            if job.valid_until and now >= job.valid_until:
                raise _WindowClosed(
                    JobStatus.EXPIRED, "Validity cutoff passed before execution began"
                )
            if not manual and not self._in_window(job, now, live=live):
                raise _WindowClosed(
                    JobStatus.MISSED, "Execution time passed outside the allowed window"
                )

        async def before_run() -> None:
            await async_check_execution(self.hass, job, self.options)
            check_window()

        interrupted = False
        try:
            # Start eagerly inside the try, but release the queue lock before
            # calling user code. Even an immediate Stop must reach finalization.
            await asyncio.sleep(0)
            check_window()
            self._notify("job_started", job)
            await async_check_execution(self.hass, job, self.options)
            conditions_pass = await async_conditions_pass(self.hass, job, before_check=before_run)
            if conditions_pass:
                warning = await async_execute_job(self.hass, job, before_run=before_run)
                if job.linkage.get("phase") == "recovering" and (
                    job.linkage.get("incomplete")
                    or warning
                    or not await self._async_confirm_recovery(job)
                ):
                    raise ExecutionFailedError(
                        "Interrupted run_for start. Could not confirm complete recovery. Check the devices"
                    )
        except _WindowClosed as err:
            status = err.status
            last_error = None
            terminal_reason = str(err)
            event = f"job_{status.value}"
        except asyncio.CancelledError:
            if asyncio.current_task() in self._stop_requests:
                status = JobStatus.CANCELLED
                last_error = None
                terminal_reason = "Stopped by request. Earlier actions may already have run"
                event = "job_cancelled"
            else:
                interrupted = True
                status = JobStatus.FAILED
                last_error = "Execution interrupted during shutdown, reload or caller cancellation"
                terminal_reason = None
                event = "job_failed"
        except ScriptAborted as err:
            status = JobStatus.SKIPPED
            last_error = None
            terminal_reason = str(err)
            event = "job_skipped"
        except Exception as err:  # Home Assistant action errors are heterogeneous
            _LOGGER.exception("Deferred action %s failed", job.id)
            status = JobStatus.FAILED
            # Arbitrary integrations can return non-UTF-8 device error text.
            # Keep one bad error from preventing the terminal queue write.
            last_error = str(err)[:500].encode("utf-8", "replace").decode() or type(err).__name__
            terminal_reason = None
            event = "job_failed"
        else:
            if not conditions_pass:
                reason = "Execution conditions were false"
                if job.condition_failure == CONDITION_CANCEL:
                    status = JobStatus.CANCELLED
                    last_error = None
                    terminal_reason = reason
                    event = "job_cancelled"
                elif job.condition_failure == CONDITION_FAIL:
                    status = JobStatus.FAILED
                    last_error = reason
                    terminal_reason = None
                    event = "job_failed"
                else:
                    status = JobStatus.SKIPPED
                    last_error = None
                    terminal_reason = reason
                    event = "job_skipped"
            else:
                status = JobStatus.COMPLETED
                last_error = None
                terminal_reason = warning if isinstance(warning, str) else None
                event = "job_completed"
        if self._handed_off:
            raise asyncio.CancelledError
        final = self.hass.async_create_task(
            self._finalize(job, revision, status, last_error, terminal_reason, event),
            f"Finalize deferred action {job.id}",
        )
        result = await async_wait_for_task(final)
        if interrupted:
            raise asyncio.CancelledError
        return result

    async def _finalize(
        self,
        job: DeferredJob,
        revision: int,
        status: JobStatus,
        last_error: str | None,
        terminal_reason: str | None,
        event: str,
    ) -> dict[str, Any]:
        """Finalize exactly the revision we claimed, even on integration unload."""
        async with self._lock:
            current = self.jobs.get(job.id)
            if (
                current is None
                or current.revision != revision
                or current.status != JobStatus.EXECUTING
            ):
                return self._public(job)
            current.status = status
            current.last_error = last_error
            current.terminal_reason = terminal_reason
            current.completed_at = utc_now()
            current.modified_at = current.completed_at
            current.revision += 1
            try:
                await self._save_and_schedule_locked()
            except (StorageError, OSError):
                self._unpublished[current.id] = event
                raise
            self._notify(event, current)
            return self._public(current)

    def _expire_locked(self, job: DeferredJob, now: datetime) -> None:
        job.status = JobStatus.EXPIRED
        job.completed_at = now
        job.modified_at = now
        job.last_error = None
        job.terminal_reason = "Validity cutoff passed before execution began"
        job.revision += 1

    def _effective_overdue(self, job: DeferredJob) -> tuple[str, timedelta]:
        policy = job.overdue_policy or self.options[CONF_OVERDUE_POLICY]
        grace_data = job.overdue_grace
        grace = (
            timedelta(**{key: float(value) for key, value in grace_data.items()})
            if grace_data is not None
            else timedelta(minutes=self.options[CONF_OVERDUE_GRACE_MINUTES])
        )
        return policy, grace

    @staticmethod
    def _validate_overdue(
        policy: str | None, grace: dict[str, float] | None
    ) -> tuple[str | None, dict[str, float] | None]:
        if policy is not None and policy not in OVERDUE_POLICIES:
            raise InvalidTimeError(f"overdue_policy must be one of {', '.join(OVERDUE_POLICIES)}")
        if grace is not None:
            if not isinstance(grace, dict):
                raise InvalidTimeError("overdue_grace must be a duration object or null")
            try:
                seconds = timedelta(
                    **{key: float(value) for key, value in grace.items()}
                ).total_seconds()
            except (TypeError, ValueError) as err:
                raise InvalidTimeError("overdue_grace is not a valid duration") from err
            if seconds < 0:
                raise InvalidTimeError("overdue_grace must not be negative")
        return policy, grace

    @staticmethod
    def _timestamp(value: str | datetime, field: str) -> datetime:
        """Interpret naive input only at the API boundary, never in the store."""
        try:
            if isinstance(value, str) and not any(
                separator in value for separator in ("T", "t", " ")
            ):
                raise ValueError
            parsed = datetime.fromisoformat(value) if isinstance(value, str) else value
            if parsed.tzinfo is not None:
                return ensure_utc(parsed, field)
            zone = dt_util.DEFAULT_TIME_ZONE
            candidates = {
                ensure_utc(parsed.replace(tzinfo=zone, fold=fold), field) for fold in (0, 1)
            }
            valid = [
                item for item in candidates if item.astimezone(zone).replace(tzinfo=None) == parsed
            ]
        except (AttributeError, TypeError, ValueError, OverflowError) as err:
            raise InvalidTimeError(f"{field} must be an ISO date and time") from err
        if not valid:
            raise InvalidTimeError(f"{field} does not exist in {zone} due to a clock change")
        if len(valid) != 1:
            raise InvalidTimeError(
                f"{field} is ambiguous in {zone}. Include an explicit UTC offset"
            )
        return valid[0]

    @classmethod
    def _parse_valid_until(
        cls, value: str | datetime | None, execute_at: datetime
    ) -> datetime | None:
        if value is None:
            return None
        cutoff = cls._timestamp(value, "valid_until")
        if cutoff <= execute_at:
            raise InvalidTimeError("valid_until must be after the scheduled execution time")
        return cutoff

    @classmethod
    def _calculate_time(
        cls, execute_at: str | datetime | None, delay: dict[str, float] | None
    ) -> datetime:
        if (execute_at is None) == (delay is None):
            raise InvalidTimeError("Provide exactly one of execute_at or delay")
        if execute_at is not None:
            result = cls._timestamp(execute_at, "execute_at")
        else:
            if not isinstance(delay, dict) or not delay:
                raise InvalidTimeError("delay must be non-empty")
            try:
                values = {key: float(value) for key, value in delay.items()}
                seconds = timedelta(**values).total_seconds()
            except (OverflowError, TypeError, ValueError) as err:
                raise InvalidTimeError("delay is not a valid duration") from err
            if seconds <= 0:
                raise InvalidTimeError("delay must be positive")
            result = utc_now() + timedelta(seconds=seconds)
        if result <= utc_now():
            raise InvalidTimeError("execution time must be in the future")
        return result

    @staticmethod
    def _validate_create_metadata(
        *,
        name: Any,
        description: Any,
        job_key: Any,
        tags: Any,
        target_entities: Any,
        conflict_mode: Any,
    ) -> tuple[str, list[str], list[str]]:
        if not isinstance(name, str) or not name.strip():
            raise ValueError("name must be a non-empty string")
        if description is not None and not isinstance(description, str):
            raise ValueError("description must be a string or null")
        if job_key is not None and not isinstance(job_key, str):
            raise ValueError("job_key must be a string or null")
        if not isinstance(tags, list) or not all(isinstance(tag, str) for tag in tags):
            raise ValueError("tags must be a list of strings")
        target_entities = normalize_entity_ids(target_entities)
        if conflict_mode not in CONFLICT_MODES:
            raise ValueError(f"conflict_mode must be one of {', '.join(CONFLICT_MODES)}")
        return name.strip(), list(tags), list(target_entities)

    def _key_matches(self, candidate: DeferredJob, mode: str) -> list[DeferredJob]:
        """Never implicitly cancel, replace or adopt the key of a live execution."""
        key = candidate.job_key
        if not key:
            return []
        # A run_for timer is hidden during its start script but already
        # owns the key. Only two unrestricted keep_all calls can coexist.
        if (
            mode != CONFLICT_KEEP_ALL
            or candidate.attribution.get("restricted")
            or key in self._create_reservations
        ) and any(
            intent.id != candidate.id and intent.job_key == key
            for intent in self._start_intents.values()
        ):
            raise ConflictError("A run_for start already uses that job key")
        matches = []
        for existing in self.jobs.values():
            if existing.job_key != key:
                continue
            if existing.status in {JobStatus.PENDING, JobStatus.PAUSED}:
                matches.append(existing)
            elif existing.status == JobStatus.EXECUTING and (
                mode != CONFLICT_KEEP_ALL or candidate.attribution.get("restricted")
            ):
                raise ConflictError("A running job already uses that job key")
        return matches

    async def async_prepare_create(
        self,
        *,
        name: str,
        sequence: list[dict[str, Any]],
        execute_at: str | datetime | None = None,
        delay: dict[str, float] | None = None,
        description: str | None = None,
        job_key: str | None = None,
        tags: list[str] | None = None,
        source: str = "unknown",
        target_entities: list[str] | None = None,
        conflict_mode: str | None = None,
        attribution: dict[str, Any] | None = None,
        linkage: dict[str, Any] | None = None,
        conditions: list[dict[str, Any]] | None = None,
        condition_failure: str = "skip",
        overdue_policy: str | None = None,
        overdue_grace: dict[str, float] | None = None,
        valid_until: str | datetime | None = None,
    ) -> _PreparedCreate:
        """Validate and reserve a create without exposing or scheduling the job."""
        mode = conflict_mode or self.options[CONF_DEFAULT_CONFLICT_MODE]
        clean_name, clean_tags, clean_targets = self._validate_create_metadata(
            name=name,
            description=description,
            job_key=job_key,
            tags=[] if tags is None else tags,
            target_entities=[] if target_entities is None else target_entities,
            conflict_mode=mode,
        )
        normalized = await async_validate_sequence(self.hass, sequence)
        normalized_conditions = await async_validate_conditions(self.hass, conditions)
        if condition_failure not in CONDITION_FAILURE_MODES:
            raise InvalidConditionError(
                f"condition_failure must be one of {', '.join(CONDITION_FAILURE_MODES)}"
            )
        overdue_policy, overdue_grace = self._validate_overdue(overdue_policy, overdue_grace)
        when = self._calculate_time(execute_at, delay)
        cutoff = self._parse_valid_until(valid_until, when)
        discovered_targets = extract_entity_ids(normalized)
        condition_entities = extract_entity_ids(normalized_conditions)
        merged_targets = merge_entity_ids(discovered_targets, clean_targets)
        now = utc_now()
        job = DeferredJob(
            id=uuid4().hex,
            name=clean_name,
            description=description,
            execute_at=when,
            sequence=normalized,
            created_at=now,
            modified_at=now,
            job_key=job_key,
            tags=clean_tags,
            source=source,
            target_entities=merged_targets,
            explicit_target_entities=clean_targets,
            condition_entities=condition_entities,
            conditions=normalized_conditions,
            condition_failure=condition_failure,
            overdue_policy=overdue_policy,
            overdue_grace=overdue_grace,
            valid_until=cutoff,
            attribution=dict(attribution or {}),
            linkage=dict(linkage or {}),
        )
        validate_json(
            [
                job.name,
                job.description,
                job.job_key,
                job.tags,
                job.source,
                job.attribution,
                job.linkage,
            ]
        )
        reservation_token = None
        async with self._lock:
            if self._unloaded:
                raise ConflictError("The manager is unloading")
            matches = self._key_matches(job, mode)
            if matches and mode == CONFLICT_REJECT:
                raise ConflictError(f"An active job already uses job_key {job_key}")
            if job_key and mode != CONFLICT_KEEP_ALL:
                if job_key in self._create_reservations:
                    raise ConflictError(f"Another create is in progress for job_key {job_key}")
                reservation_token = uuid4().hex
                self._create_reservations[job_key] = reservation_token
        return _PreparedCreate(job, mode, reservation_token)

    async def _restore_uncertain_start_locked(self) -> None:
        """Persist the corrected start state after a cancelled or unverified write."""

        # Store can finish writing before cancellation or a readback error. A restart
        # before the normal retry could recover a step we never dispatched,
        # or run a timer we already compensated. Try once under the same lock.
        async def repair() -> None:
            try:
                await self._save_and_schedule_locked(retry=True)
            except (StorageError, OSError, asyncio.CancelledError):
                # The store task itself can be cancelled. Leave the bounded
                # retry armed and let the owner continue compensation.
                pass

        # Keep the lock through verification. Cancelling just the verification
        # would pause storage and prevent cleanup after a successful turn-off.
        await async_wait_for_task(self.hass.async_create_task(repair(), "Repair run_for start"))

    async def async_record_start(
        self, prepared: _PreparedCreate, recovery: list[dict], *, incomplete: bool = False
    ) -> None:
        """Journal an in-progress start, without exposing an armed timer."""
        async with self._lock:
            if self._unloaded:
                raise ManagerUnavailableError("Deferred Actions is unloading")
            key = prepared.job.job_key
            if key and self._create_reservations.get(key) != prepared.reservation_token:
                raise ConflictError("Another create is in progress for that job key")
            matches = self._key_matches(prepared.job, prepared.conflict_mode)
            if matches and prepared.conflict_mode == CONFLICT_REJECT:
                raise ConflictError("An active job already uses that job key")
            intent = deepcopy(prepared.job)
            intent.status = JobStatus.EXECUTING
            intent.linkage.update(
                operation="run_for", phase="starting", recovery=recovery, incomplete=incomplete
            )
            previous = self._start_intents.get(intent.id)
            writable = not self._retry_delay
            self._start_intents[intent.id] = intent
            try:
                await self._save_and_schedule_locked()
            except BaseException as err:
                if previous is None:
                    self._start_intents.pop(intent.id, None)
                else:
                    self._start_intents[intent.id] = previous
                if writable and isinstance(err, (asyncio.CancelledError, StorageError, OSError)):
                    await self._restore_uncertain_start_locked()
                raise

    async def async_restrict_start_recovery(
        self, prepared: _PreparedCreate, recovery: list[dict], *, incomplete: bool
    ) -> None:
        """Drop a checkpoint that failed its final checks before dispatch."""
        async with self._lock:
            intent = self._start_intents.get(prepared.job.id)
            if intent is None:
                return
            # Compensation itself can block. A restart during that interval
            # must only consider the steps that actually reached dispatch.
            intent.linkage.update(recovery=recovery, incomplete=incomplete)
            try:
                await self._save_and_schedule_locked()
            except asyncio.CancelledError:
                # This correction runs inside shielded cleanup. A cancelled
                # Store write must not skip the turn-off or strand the intent.
                await self._restore_uncertain_start_locked()
            except (StorageError, OSError):
                # The normal retry will use the corrected in-memory snapshot.
                # Still attempt the eligible turn-offs during an outage.
                pass

    async def async_fail_start(self, prepared: _PreparedCreate, *, compensated: bool) -> None:
        """Retain unfinished end actions for review, never as runnable timers."""
        async with self._lock:
            job = prepared.job
            self._start_intents.pop(job.id, None)
            if not compensated:
                job.status = JobStatus.FAILED
                job.linkage["phase"] = "review"
                job.last_error = "run_for could not finish safely. Check the target and end action"
                job.completed_at = job.modified_at = utc_now()
                job.revision += 1
                self.jobs[job.id] = job
            try:
                await self._save_and_schedule_locked()
            except (StorageError, OSError, asyncio.CancelledError) as err:
                if not compensated:
                    self._unpublished[job.id] = "job_failed"
                if isinstance(err, asyncio.CancelledError):
                    # The turn-off has already been attempted. Save its outcome
                    # before a restart can replay the previous start marker.
                    await self._restore_uncertain_start_locked()
                return
            if not compensated:
                self._notify("job_failed", job)

    async def async_abort_create(self, prepared: _PreparedCreate) -> None:
        """Release a create reservation after its surrounding operation failed."""
        if prepared.reservation_token is None or prepared.job.job_key is None:
            return
        async with self._lock:
            if self._create_reservations.get(prepared.job.job_key) == prepared.reservation_token:
                del self._create_reservations[prepared.job.job_key]

    async def async_commit_create(self, prepared: _PreparedCreate) -> dict[str, Any]:
        """Commit a previously validated create atomically and durably."""
        candidate = prepared.job
        mode = prepared.conflict_mode
        async with self._lock:
            if self._unloaded:
                raise ConflictError("The manager is unloading")
            if prepared.reservation_token is not None and (
                candidate.job_key is None
                or self._create_reservations.get(candidate.job_key) != prepared.reservation_token
            ):
                raise ConflictError("The create reservation is no longer valid")
            try:
                matches = self._key_matches(candidate, mode)
                if candidate.attribution.get("restricted") and (
                    matches or candidate.job_key in self._create_reservations
                ):
                    raise ConflictError("An active job already uses that job key")
                now = utc_now()
                snapshots = {job.id: deepcopy(job) for job in matches}
                cancelled: list[DeferredJob] = []
                intent = self._start_intents.pop(candidate.id, None)
                writable = not self._retry_delay
                try:
                    if matches and mode == CONFLICT_REJECT:
                        raise ConflictError(
                            f"An active job already uses job_key {candidate.job_key}"
                        )
                    if matches and mode == CONFLICT_REPLACE:
                        job = max(matches, key=lambda item: item.created_at)
                        for existing in matches:
                            if existing.id == job.id:
                                continue
                            existing.status = JobStatus.CANCELLED
                            existing.completed_at = now
                            existing.modified_at = now
                            existing.revision += 1
                            cancelled.append(existing)
                        job.name = candidate.name
                        job.description = candidate.description
                        job.sequence = candidate.sequence
                        job.conditions = candidate.conditions
                        job.condition_failure = candidate.condition_failure
                        job.execute_at = candidate.execute_at
                        job.valid_until = candidate.valid_until
                        job.overdue_policy = candidate.overdue_policy
                        job.overdue_grace = candidate.overdue_grace
                        job.tags = candidate.tags
                        job.source = candidate.source
                        job.attribution = dict(candidate.attribution)
                        job.linkage = dict(candidate.linkage)
                        job.target_entities = candidate.target_entities
                        job.explicit_target_entities = candidate.explicit_target_entities
                        job.condition_entities = candidate.condition_entities
                        job.status = JobStatus.PENDING
                        job.completed_at = None
                        job.last_error = None
                        job.terminal_reason = None
                        job.modified_at = now
                        job.revision += 1
                        await self._save_and_schedule_locked()
                        for existing in cancelled:
                            self._notify("job_cancelled", existing)
                        self._notify("job_updated", job)
                        return self._public(job)
                    if matches and mode == CONFLICT_CANCEL:
                        for existing in matches:
                            existing.status = JobStatus.CANCELLED
                            existing.completed_at = now
                            existing.modified_at = now
                            existing.revision += 1
                            cancelled.append(existing)
                    self.jobs[candidate.id] = candidate
                    await self._save_and_schedule_locked()
                    for existing in cancelled:
                        self._notify("job_cancelled", existing)
                    self._notify("job_created", candidate)
                    return self._public(candidate)
                except BaseException as err:
                    self.jobs.pop(candidate.id, None)
                    if intent:
                        self._start_intents[intent.id] = intent
                    self.jobs.update(snapshots)
                    if (
                        intent
                        and writable
                        and isinstance(err, (asyncio.CancelledError, StorageError, OSError))
                    ):
                        await self._restore_uncertain_start_locked()
                    self._async_reschedule_locked()
                    raise
            finally:
                if (
                    prepared.reservation_token is not None
                    # A failed arm restores the intent. Keep its exclusive
                    # key until run_for finishes compensation and cleanup.
                    and candidate.id not in self._start_intents
                    and candidate.job_key is not None
                    and self._create_reservations.get(candidate.job_key)
                    == prepared.reservation_token
                ):
                    del self._create_reservations[candidate.job_key]

    async def async_create(self, **kwargs: Any) -> dict[str, Any]:
        """Validate and commit a new deferred action."""
        prepared = await self.async_prepare_create(**kwargs)
        try:
            return await self.async_commit_create(prepared)
        except BaseException:
            await self.async_abort_create(prepared)
            raise

    async def async_create_safe(
        self,
        *,
        name: str,
        action: str | None = None,
        service: str | None = None,
        target_entities: list[str] | str,
        data: dict[str, Any] | None = None,
        conditions: list[dict[str, Any]] | None = None,
        attribution: dict[str, Any] | None = None,
        restricted_user: User | None = None,
        **job_data: Any,
    ) -> dict[str, Any]:
        """Create an ordinary job through the deliberately restricted interface."""
        allowed_job_fields = {
            "execute_at",
            "delay",
            "description",
            "job_key",
            "tags",
            "conflict_mode",
            "condition_failure",
            "overdue_policy",
            "overdue_grace",
            "valid_until",
        }
        unsupported_job_fields = set(job_data) - allowed_job_fields
        if unsupported_job_fields:
            raise UnsafeActionError(
                f"fields are not accepted by create_safe: {', '.join(sorted(unsupported_job_fields))}"
            )
        if bool(action) == bool(service):
            raise UnsafeActionError("Provide exactly one of action or service")
        requested = action or service
        entities = [target_entities] if isinstance(target_entities, str) else list(target_entities)
        service_data = dict(data or {})
        validate_safe_config(requested, entities, service_data, conditions or [], self.options)
        safe_attribution = dict(attribution or {})
        safe_attribution["interface"] = "create_safe"
        if restricted_user:
            check_safe_permissions(restricted_user, entities, conditions or [])
            restrict_conflict_mode(job_data)
            safe_attribution["restricted"] = True
        return await self.async_create(
            name=name,
            sequence=[
                {"action": requested, "target": {"entity_id": entities}, "data": service_data}
            ],
            target_entities=entities,
            conditions=conditions,
            source="safe_service",
            attribution=safe_attribution,
            **job_data,
        )

    def resolve(
        self,
        *,
        job_id: str | JobSelector | None = None,
        job_key: str | None = None,
        name: str | None = None,
        target_entity: str | None = None,
        most_recent_pending: bool = False,
    ) -> DeferredJob:
        if isinstance(job_id, JobSelector):
            selector = job_id
            job = self.resolve(job_id=selector.job_id, job_key=selector.job_key)
            if selector.job_key and job.status in HISTORY_STATUSES:
                raise JobNotFoundError("No active job matched. Use a job_id for history")
            if (
                selector.expected_revision is not None
                and selector.expected_revision != job.revision
            ):
                raise RevisionConflictError(
                    f"Expected revision {selector.expected_revision}, current revision is {job.revision}"
                )
            return job
        if not any((job_id, job_key, name, target_entity, most_recent_pending)):
            raise ValueError("Specify a job selector")
        if job_id:
            if any((job_key, name, target_entity, most_recent_pending)):
                raise ValueError("Use job_id on its own")
            if job := self.jobs.get(job_id):
                return job
            raise JobNotFoundError(f"Deferred action {job_id} was not found")
        matches = list(self.jobs.values())
        if job_key:
            matches = [j for j in matches if j.job_key == job_key]
        if name:
            matches = [j for j in matches if j.name.casefold() == name.casefold()]
        if target_entity:
            matches = [
                j
                for j in matches
                if target_entity in j.target_entities or target_entity in j.condition_entities
            ]
        if job_key:
            active = [j for j in matches if j.status not in HISTORY_STATUSES]
            matches = active or matches
        if most_recent_pending:
            matches = [j for j in matches if j.status == JobStatus.PENDING]
            if matches:
                return max(matches, key=lambda item: item.created_at)
        if not matches:
            raise JobNotFoundError("No deferred action matched")
        if len(matches) > 1:
            raise AmbiguousJobError(
                [{"id": j.id, "name": j.name, "status": j.status.value} for j in matches]
            )
        return matches[0]

    async def async_read(self, operation: str, *, panel: bool, **filters: Any) -> dict[str, Any]:
        """Do not publish an in-flight mutation that may still roll back."""
        async with self._lock:
            if not self.available:
                raise ManagerUnavailableError("Deferred Actions is reloading")
            if operation == "get":
                return {"job": self.async_get(**filters)}
            result = self.async_list(**filters)
            if panel:
                result.update(
                    snapshot_id=self._snapshot_id,
                    quarantined=len(self.invalid_records),
                    storage_healthy=not self._retry_delay,
                    default_conflict_mode=self.options[CONF_DEFAULT_CONFLICT_MODE],
                )
            return result

    def async_get(self, **selector: Any) -> dict[str, Any]:
        return self._public(self.resolve(**selector))

    def async_list(
        self,
        *,
        statuses: list[str] | None = None,
        pending_only: bool = False,
        due_before: str | None = None,
        due_after: str | None = None,
        name_query: str | None = None,
        job_key: str | None = None,
        tag: str | None = None,
        source: str | None = None,
        target_entity: str | None = None,
        include_history: bool = True,
        limit: int | None = 100,
        offset: int = 0,
        descending: bool = False,
    ) -> dict[str, Any]:
        jobs = list(self.jobs.values())
        if pending_only:
            jobs = [j for j in jobs if j.status == JobStatus.PENDING]
        elif statuses:
            wanted = {JobStatus(value) for value in statuses}
            jobs = [j for j in jobs if j.status in wanted]
        elif not include_history:
            jobs = [j for j in jobs if j.status not in HISTORY_STATUSES]
        if due_before:
            before = self._timestamp(due_before, "due_before")
            jobs = [j for j in jobs if j.execute_at <= before]
        if due_after:
            after = self._timestamp(due_after, "due_after")
            jobs = [j for j in jobs if j.execute_at >= after]
        if name_query:
            query = name_query.casefold()
            jobs = [j for j in jobs if query in j.name.casefold()]
        if job_key:
            jobs = [j for j in jobs if j.job_key == job_key]
        if tag:
            jobs = [j for j in jobs if tag in j.tags]
        if source:
            jobs = [j for j in jobs if j.source == source]
        if target_entity:
            jobs = [
                j
                for j in jobs
                if target_entity in j.target_entities or target_entity in j.condition_entities
            ]
        jobs.sort(
            key=lambda j: (j.status != JobStatus.PENDING, j.execute_at, j.created_at, j.id),
            reverse=descending,
        )
        total = len(jobs)
        selected = jobs[offset:] if limit is None else jobs[offset : offset + limit]
        return {
            "count": total,
            "jobs": [self._public(j) for j in selected],
            "more": offset + len(selected) < total,
        }

    async def async_update(
        self,
        job_id: str | JobSelector,
        expected_revision: int | None = None,
        *,
        actor: Context | None = None,
        **changes: Any,
    ) -> dict[str, Any]:
        allowed = {
            "execute_at",
            "delay",
            "name",
            "description",
            "sequence",
            "job_key",
            "tags",
            "target_entities",
            "conditions",
            "condition_failure",
            "overdue_policy",
            "overdue_grace",
            "valid_until",
        }
        unknown = set(changes) - allowed
        if unknown:
            raise ValueError(f"Unknown update fields: {', '.join(sorted(unknown))}")
        if not changes:
            raise ValueError("At least one update field is required")
        if "name" in changes:
            if not isinstance(changes["name"], str) or not changes["name"].strip():
                raise ValueError("name must be a non-empty string")
            changes["name"] = changes["name"].strip()
        if (
            "description" in changes
            and changes["description"] is not None
            and not isinstance(changes["description"], str)
        ):
            raise ValueError("description must be a string or null")
        if (
            "job_key" in changes
            and changes["job_key"] is not None
            and not isinstance(changes["job_key"], str)
        ):
            raise ValueError("job_key must be a string or null")
        if "tags" in changes and (
            not isinstance(changes["tags"], list)
            or not all(isinstance(tag, str) for tag in changes["tags"])
        ):
            raise ValueError("tags must be a list of strings")
        validate_json([changes.get(field) for field in ("name", "description", "job_key", "tags")])
        if "target_entities" in changes:
            changes["target_entities"] = normalize_entity_ids(changes["target_entities"])
        if "sequence" in changes:
            changes["sequence"] = await async_validate_sequence(self.hass, changes["sequence"])
        if "conditions" in changes:
            changes["conditions"] = await async_validate_conditions(
                self.hass, changes["conditions"]
            )
        if (
            "condition_failure" in changes
            and changes["condition_failure"] not in CONDITION_FAILURE_MODES
        ):
            raise InvalidConditionError(
                f"condition_failure must be one of {', '.join(CONDITION_FAILURE_MODES)}"
            )
        if "overdue_policy" in changes or "overdue_grace" in changes:
            self._validate_overdue(changes.get("overdue_policy"), changes.get("overdue_grace"))
        async with self._lock:
            job = self.resolve(job_id=job_id)
            if job.status not in {JobStatus.PENDING, JobStatus.PAUSED}:
                raise InvalidStatusError(f"Cannot edit a {job.status.value} job")
            if expected_revision is not None and job.revision != expected_revision:
                raise RevisionConflictError(
                    f"Expected revision {expected_revision}, current revision is {job.revision}"
                )
            if "job_key" in changes:
                new_job_key = changes["job_key"]
                if (
                    new_job_key
                    and new_job_key != job.job_key
                    and (
                        new_job_key in self._create_reservations
                        or any(j.job_key == new_job_key for j in self._start_intents.values())
                    )
                ):
                    raise ConflictError("A create is in progress for that job_key")
                if new_job_key is not None and new_job_key != job.job_key:
                    conflict = next(
                        (
                            other
                            for other in self.jobs.values()
                            if other.id != job.id
                            and other.job_key == new_job_key
                            and other.status not in HISTORY_STATUSES
                        ),
                        None,
                    )
                    if conflict is not None:
                        raise ConflictError(f"An active job already uses job_key {new_job_key}")
            if "execute_at" in changes or "delay" in changes:
                changes["execute_at"] = self._calculate_time(
                    changes.get("execute_at"), changes.pop("delay", None)
                )
            when = changes.get("execute_at", job.execute_at)
            if "valid_until" in changes:
                changes["valid_until"] = self._parse_valid_until(changes["valid_until"], when)
            elif job.valid_until and when >= job.valid_until:
                raise InvalidTimeError("execution time must be before valid_until")
            snapshot = deepcopy(job)
            if actor:
                job.attribution["last_edited_by_user_id"] = actor.user_id
                if needs_review(job) or "sequence" in changes or "conditions" in changes:
                    job.attribution.update(
                        execution_user_id=actor.user_id,
                        execution_context_id=actor.id,
                        restricted=False,
                    )
            if (
                job.linkage.get("phase") == "recovering"
                and "sequence" in changes
                and changes["sequence"] != job.sequence
            ):
                # A replacement is an ordinary user script, no longer the
                # generated, literal turn-off subset of an interrupted start.
                job.linkage.pop("phase")
                job.linkage.pop("incomplete", None)
            if "sequence" in changes and changes["sequence"] != job.sequence:
                job.linkage.pop("combined", None)
            for key, value in changes.items():
                setattr(job, key, value)
            if "sequence" in changes or "target_entities" in changes:
                if "target_entities" in changes:
                    job.explicit_target_entities = list(changes["target_entities"] or [])
                job.target_entities = merge_entity_ids(
                    extract_entity_ids(job.sequence), job.explicit_target_entities
                )
            if "conditions" in changes:
                job.condition_entities = extract_entity_ids(job.conditions)
            if job.valid_until and job.valid_until <= utc_now():
                self._expire_locked(job, utc_now())
                await self._durable_save_with_rollback_locked({job.id: snapshot})
                self._notify("job_expired", job)
                return self._public(job)
            job.modified_at = utc_now()
            job.revision += 1
            await self._durable_save_with_rollback_locked({job.id: snapshot})
            self._notify("job_updated", job)
            return self._public(job)

    async def async_reschedule(
        self,
        job_id: str | JobSelector,
        *,
        execute_at: str | None = None,
        delay: dict[str, float] | None = None,
    ) -> dict[str, Any]:
        when = self._calculate_time(execute_at, delay)
        async with self._lock:
            job = self.resolve(job_id=job_id)
            if job.status not in {JobStatus.PENDING, JobStatus.PAUSED}:
                raise InvalidStatusError(f"Cannot reschedule a {job.status.value} job")
            if job.valid_until and when >= job.valid_until:
                raise InvalidTimeError("execution time must be before valid_until")
            snapshot = deepcopy(job)
            job.execute_at = when
            job.modified_at = utc_now()
            job.revision += 1
            await self._durable_save_with_rollback_locked({job.id: snapshot})
            self._notify("job_updated", job)
            return self._public(job)

    async def async_extend(
        self, job_id: str | JobSelector, duration: dict[str, float]
    ) -> dict[str, Any]:
        seconds = timedelta(
            **{key: float(value) for key, value in duration.items()}
        ).total_seconds()
        if not seconds:
            raise InvalidTimeError("duration must not be zero")
        async with self._lock:
            job = self.resolve(job_id=job_id)
            if job.status not in {JobStatus.PENDING, JobStatus.PAUSED}:
                raise InvalidStatusError(f"Cannot extend a {job.status.value} job")
            when = job.execute_at + timedelta(seconds=seconds)
            if when <= utc_now():
                raise InvalidTimeError("resulting execution time must be in the future")
            if job.valid_until and when >= job.valid_until:
                raise InvalidTimeError("resulting execution time must be before valid_until")
            snapshot = deepcopy(job)
            job.execute_at = when
            job.modified_at = utc_now()
            job.revision += 1
            await self._durable_save_with_rollback_locked({job.id: snapshot})
            self._notify("job_updated", job)
            return self._public(job)

    async def async_snooze(
        self, job_id: str | JobSelector, duration: dict[str, float]
    ) -> dict[str, Any]:
        """Move a pending job later relative to its current scheduled time."""
        try:
            seconds = timedelta(
                **{key: float(value) for key, value in duration.items()}
            ).total_seconds()
        except (TypeError, ValueError) as err:
            raise InvalidTimeError("duration is not valid") from err
        if seconds <= 0:
            raise InvalidTimeError("snooze duration must be positive")
        async with self._lock:
            job = self.resolve(job_id=job_id)
            if job.status != JobStatus.PENDING:
                raise InvalidStatusError(f"Cannot snooze a {job.status.value} job")
            when = job.execute_at + timedelta(seconds=seconds)
            if job.valid_until and when >= job.valid_until:
                raise InvalidTimeError("snooze would reach or pass valid_until")
            snapshot = deepcopy(job)
            job.execute_at = when
            job.modified_at = utc_now()
            job.revision += 1
            await self._durable_save_with_rollback_locked({job.id: snapshot})
            self._notify("job_updated", job)
            return self._public(job)

    async def _async_transition(
        self, job_id: str | JobSelector, source: set[JobStatus], target: JobStatus, event: str
    ) -> dict[str, Any]:
        async with self._lock:
            job = self.resolve(job_id=job_id)
            if job.status not in source:
                raise InvalidStatusError(
                    f"Cannot {event.removeprefix('job_')} a {job.status.value} job"
                )
            snapshot = deepcopy(job)
            job.status = target
            job.modified_at = utc_now()
            job.revision += 1
            if target in HISTORY_STATUSES:
                job.completed_at = job.modified_at
            await self._durable_save_with_rollback_locked({job.id: snapshot})
            self._notify(event, job)
            return self._public(job)

    async def async_cancel(self, job_id: str | JobSelector) -> dict[str, Any]:
        return await self._async_transition(
            job_id, {JobStatus.PENDING, JobStatus.PAUSED}, JobStatus.CANCELLED, "job_cancelled"
        )

    async def async_pause(self, job_id: str | JobSelector) -> dict[str, Any]:
        return await self._async_transition(
            job_id, {JobStatus.PENDING}, JobStatus.PAUSED, "job_paused"
        )

    async def async_resume(
        self,
        job_id: str | JobSelector,
        *,
        execute_at: str | None = None,
        delay: dict[str, float] | None = None,
    ) -> dict[str, Any]:
        replacement = (
            self._calculate_time(execute_at, delay)
            if execute_at is not None or delay is not None
            else None
        )
        async with self._lock:
            job = self.resolve(job_id=job_id)
            if job.status != JobStatus.PAUSED:
                raise InvalidStatusError(f"Cannot resume a {job.status.value} job")
            snapshot = deepcopy(job)
            now = utc_now()
            if replacement:
                if job.valid_until and replacement >= job.valid_until:
                    raise InvalidTimeError("execution time must be before valid_until")
                job.execute_at = replacement
            elif job.execute_at <= now:
                if job.valid_until and job.valid_until <= now:
                    self._expire_locked(job, now)
                    await self._durable_save_with_rollback_locked({job.id: snapshot})
                    self._notify("job_expired", job)
                    return self._public(job)
                if not self._in_window(job, now):
                    self._miss(job, now, "Execution time passed while the job was paused")
                    await self._durable_save_with_rollback_locked({job.id: snapshot})
                    self._notify("job_missed", job)
                    return self._public(job)
            job.status = JobStatus.PENDING
            job.modified_at = now
            job.revision += 1
            await self._durable_save_with_rollback_locked({job.id: snapshot})
            self._notify("job_resumed", job)
            return self._public(job)

    async def async_execute_now(
        self, job_id: str | JobSelector, *, actor: Context | None = None
    ) -> dict[str, Any]:
        async with self._lock:
            job = self.resolve(job_id=job_id)
            if self._unloaded:
                raise ManagerUnavailableError("Deferred Actions is unloading")
            if job.status not in {
                JobStatus.PENDING,
                JobStatus.PAUSED,
                JobStatus.FAILED,
                JobStatus.MISSED,
            }:
                raise InvalidStatusError(f"Cannot execute a {job.status.value} job")
            snapshot = deepcopy(job)
            now = utc_now()
            if job.valid_until and job.valid_until <= now:
                self._expire_locked(job, now)
                await self._durable_save_with_rollback_locked({job.id: snapshot})
                self._notify("job_expired", job)
                return self._public(job)
            if actor:
                job.attribution["run_requested_by_user_id"] = actor.user_id
            job.status = JobStatus.EXECUTING
            job.completed_at = None
            job.last_error = None
            job.terminal_reason = None
            job.modified_at = now
            job.revision += 1
            await self._durable_save_with_rollback_locked({job.id: snapshot})
            task = self._start_locked(job, manual=True)
        return await async_wait_for_task(task, interrupt=True)

    async def async_delete(self, job_id: str | JobSelector) -> dict[str, Any]:
        async with self._lock:
            job = self.resolve(job_id=job_id)
            if job.status == JobStatus.EXECUTING:
                raise InvalidStatusError("An executing job cannot be deleted")
            data = self._public(job)
            snapshot = deepcopy(job)
            del self.jobs[job.id]
            await self._durable_save_with_rollback_locked({job.id: snapshot})
            self._notify("job_deleted", job, job_id=job.id)
            return {"deleted": data}

    async def async_duplicate(
        self,
        job_id: str | JobSelector,
        *,
        execute_at: str | None = None,
        delay: dict[str, float] | None = None,
        name: str | None = None,
        actor: Context | None = None,
    ) -> dict[str, Any]:
        async with self._lock:
            original = deepcopy(self.resolve(job_id=job_id))
        when = self._calculate_time(execute_at, delay)
        validity_window = (
            original.valid_until - original.execute_at if original.valid_until else None
        )
        duplicate_valid_until = when + validity_window if validity_window is not None else None
        return await self.async_create(
            name=name or f"{original.name} (copy)",
            description=original.description,
            sequence=original.sequence,
            execute_at=when,
            tags=original.tags,
            source=original.source,
            target_entities=original.explicit_target_entities,
            conditions=original.conditions,
            condition_failure=original.condition_failure,
            overdue_policy=original.overdue_policy,
            overdue_grace=original.overdue_grace,
            valid_until=duplicate_valid_until,
            attribution=attribution(actor, "duplicate") if actor else original.attribution,
            linkage={
                "duplicated_from": original.id,
                "original_creator": original.attribution.get("created_by_user_id"),
            },
            conflict_mode=CONFLICT_KEEP_ALL,
        )

    async def async_cancel_all(
        self,
        *,
        confirm_bulk: bool,
        statuses: list[str] | None = None,
        tag: str | None = None,
        job_key: str | None = None,
    ) -> dict[str, Any]:
        if not confirm_bulk:
            raise BulkConfirmationError("confirm_bulk must be true")
        if not any((statuses, tag, job_key)):
            raise BulkConfirmationError("A selector is required for bulk cancellation")
        wanted = {JobStatus(value) for value in statuses} if statuses else None
        async with self._lock:
            candidates = [
                job
                for job in self.jobs.values()
                if job.status in {JobStatus.PENDING, JobStatus.PAUSED}
                and (wanted is None or job.status in wanted)
                and (tag is None or tag in job.tags)
                and (job_key is None or job.job_key == job_key)
            ]
            candidates.sort(
                key=lambda job: (
                    job.status != JobStatus.PENDING,
                    job.execute_at,
                    job.created_at,
                )
            )
            if not candidates:
                return {"count": 0, "jobs": []}
            snapshots = {job.id: deepcopy(job) for job in candidates}
            now = utc_now()
            for job in candidates:
                job.status = JobStatus.CANCELLED
                job.completed_at = now
                job.modified_at = now
                job.revision += 1
            await self._durable_save_with_rollback_locked(snapshots)
            for job in candidates:
                self._notify("job_cancelled", job)
            return {
                "count": len(candidates),
                "jobs": [self._public(job) for job in candidates],
            }

    async def async_delete_history(
        self, *, confirm_bulk: bool, statuses: list[str] | None = None, before: str | None = None
    ) -> dict[str, Any]:
        if not confirm_bulk or not any((statuses, before)):
            raise BulkConfirmationError("confirm_bulk and a selector are required")
        before_dt = self._timestamp(before, "before") if before else None
        history_statuses = {JobStatus(value) for value in HISTORY_STATUSES}
        wanted = {JobStatus(value) for value in statuses} if statuses else history_statuses
        invalid_statuses = wanted - history_statuses
        if invalid_statuses:
            invalid = ", ".join(sorted(status.value for status in invalid_statuses))
            raise InvalidStatusError(
                f"delete_history only accepts history statuses; invalid: {invalid}"
            )
        async with self._lock:
            selected = [
                job
                for job in self.jobs.values()
                if job.status in wanted
                and (before_dt is None or (job.completed_at and job.completed_at < before_dt))
            ]
            snapshots = {job.id: deepcopy(job) for job in selected}
            for job in selected:
                del self.jobs[job.id]
            if snapshots:
                await self._durable_save_with_rollback_locked(snapshots)
        if selected:
            self._notify("history_cleaned", count=len(selected))
        return {"deleted_count": len(selected)}

    async def async_cleanup_history(self) -> dict[str, Any]:
        if not self.options[CONF_HISTORY_ENABLED]:
            cutoff = utc_now()
            maximum = 0
        else:
            cutoff = utc_now() - timedelta(days=self.options[CONF_HISTORY_RETENTION_DAYS])
            maximum = self.options[CONF_MAX_HISTORY_RECORDS]
        async with self._lock:
            if self._unloaded:
                return {"deleted_count": 0}
            history = sorted(
                (j for j in self.jobs.values() if j.status in HISTORY_STATUSES),
                key=lambda j: j.completed_at or j.modified_at,
                reverse=True,
            )
            remove = {j.id for j in history if (j.completed_at or j.modified_at) < cutoff}
            remove.update(j.id for j in history[maximum:])
            snapshots = {job_id: deepcopy(self.jobs[job_id]) for job_id in remove}
            for job_id in remove:
                del self.jobs[job_id]
            if snapshots:
                await self._durable_save_with_rollback_locked(snapshots)
        if remove:
            self._notify("history_cleaned", count=len(remove))
        return {"deleted_count": len(remove)}

    def summary(self) -> dict[str, Any]:
        counts = Counter(job.status.value for job in self.jobs.values())
        pending = sorted(
            (j for j in self.jobs.values() if j.status == JobStatus.PENDING),
            key=lambda j: j.execute_at,
        )
        next_job = pending[0] if pending else None
        local_tz = dt_util.get_time_zone(self.hass.config.time_zone) or dt_util.UTC
        return {
            "pending": counts["pending"],
            "paused": counts["paused"],
            "failed": counts["failed"],
            "counts": dict(counts),
            "storage_healthy": not self._retry_delay,
            "invalid_records": len(self.invalid_records),
            "next_job_id": next_job.id if next_job else None,
            "next_job_name": next_job.name if next_job else None,
            "next_execution": next_job.execute_at.isoformat().replace("+00:00", "Z")
            if next_job
            else None,
            "next_execution_local": local_isoformat(next_job.execute_at, local_tz)
            if next_job
            else None,
        }

"""Cancellation boundaries for Deferred Actions tasks."""

import asyncio
from contextvars import ContextVar
from weakref import ReferenceType, ref

_OWNERS: ContextVar[tuple[ReferenceType[asyncio.Task], ...]] = ContextVar(
    "deferred_action_owners", default=()
)


def mark_execution() -> None:
    """Record the owner in its dedicated task and any descendant HA calls."""
    task = asyncio.current_task()
    if task is not None:
        _OWNERS.set((*_OWNERS.get(), ref(task)))


def execution_ancestors() -> set[asyncio.Task]:
    """Only live tasks can be waiting on the service that initiated a reload."""
    return {task for owner in _OWNERS.get() if (task := owner()) and not task.done()}


async def async_wait_for_task[T](task: asyncio.Task[T], *, interrupt: bool = False) -> T:
    """Finish an owned task before propagating cancellation of its caller.

    A running script may receive one cancellation so it stops its remaining
    steps. Store writes and finalizers must finish uninterrupted. Keep the
    shield on every wait since caller stop, timeout and reload can overlap.
    """
    cancelled = False
    while True:
        try:
            result = await asyncio.shield(task)
            break
        except asyncio.CancelledError:
            if task.cancelled():
                raise
            if interrupt and not cancelled and not task.cancelling():
                task.cancel()
            cancelled = True
    if cancelled:
        raise asyncio.CancelledError
    return result

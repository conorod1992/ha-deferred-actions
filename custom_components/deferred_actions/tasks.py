"""Cancellation boundaries for Deferred Actions tasks."""

import asyncio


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

"""Show committed lifecycle changes without copying jobs or errors into Logbook."""

from collections.abc import Callable
from typing import Any

from homeassistant.components.logbook import (
    LOGBOOK_ENTRY_MESSAGE,
    LOGBOOK_ENTRY_NAME,
    LazyEventPartialState,
)
from homeassistant.core import HomeAssistant, callback

from .const import DOMAIN, EVENT_PREFIX

_MESSAGES = {
    "created": "scheduled an action",
    "updated": "updated a schedule",
    "paused": "paused a schedule",
    "resumed": "resumed a schedule",
    "started": "started a script",
    "completed": "finished a script",
    "failed": "recorded a failed action",
    "cancelled": "cancelled an action",
    "skipped": "skipped an action",
    "missed": "missed a scheduled action",
    "expired": "expired an action",
    "deleted": "deleted a record",
}


@callback
def async_describe_events(
    hass: HomeAssistant,
    async_describe_event: Callable[
        [str, str, Callable[[LazyEventPartialState], dict[str, Any]]], None
    ],
) -> None:
    """Render the visibility chosen at the time of each transition."""
    for suffix, message in _MESSAGES.items():
        async_describe_event(DOMAIN, EVENT_PREFIX + suffix, _description(message))


def _description(message: str) -> Callable[[LazyEventPartialState], dict[str, Any]]:
    @callback
    def describe(event: LazyEventPartialState) -> dict[str, Any]:
        data = getattr(event, "data", None) or {}
        name = data.get("name")
        text = message
        if data.get("logbook_show_name") is True and isinstance(name, str) and name.strip():
            text = f"{message} · {' '.join(name.split())[:120]}"
        return {LOGBOOK_ENTRY_NAME: "Deferred Actions", LOGBOOK_ENTRY_MESSAGE: text}

    return describe

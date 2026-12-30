"""Authenticated WebSocket API for the Deferred Actions panel."""

from __future__ import annotations

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.dispatcher import async_dispatcher_connect

from .const import DOMAIN, SIGNAL_PANEL
from .models import AmbiguousJobError, DeferredActionsError, ManagerUnavailableError
from .services import async_dispatch

COMMANDS = (
    "list",
    "run_for_options",
    "get",
    "create",
    "update",
    "reschedule",
    "extend",
    "snooze",
    "cancel",
    "delete",
    "pause",
    "resume",
    "execute_now",
    "stop",
    "duplicate",
)


def _manager(hass: HomeAssistant):
    for entry in hass.config_entries.async_entries(DOMAIN):
        try:
            manager = entry.runtime_data.manager
        except (AttributeError, RuntimeError):
            continue
        if manager.available:
            return manager
    raise ManagerUnavailableError("Deferred Actions is temporarily unavailable")


def _make_handler(operation: str):
    @websocket_api.websocket_command(
        {vol.Required("type"): f"{DOMAIN}/{operation}", vol.Optional("data", default={}): dict}
    )
    @websocket_api.require_admin
    @websocket_api.async_response
    async def handler(hass: HomeAssistant, connection, msg):
        try:
            result = await async_dispatch(
                _manager(hass), operation, dict(msg["data"]), connection.context(msg), panel=True
            )
        except AmbiguousJobError as err:
            connection.send_result(
                msg["id"],
                {
                    "success": False,
                    "error": {"code": err.code, "message": str(err)},
                    "candidates": err.candidates,
                },
            )
        except DeferredActionsError as err:
            connection.send_error(msg["id"], err.code, str(err))
        except (KeyError, OverflowError, TypeError, ValueError) as err:
            connection.send_error(msg["id"], "invalid_request", str(err))
        else:
            connection.send_result(msg["id"], result)

    handler.__name__ = f"websocket_{operation}"
    return handler


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/subscribe"})
@websocket_api.require_admin
@callback
def websocket_subscribe(hass: HomeAssistant, connection, msg):
    """Subscribe an authenticated administrator to queue changes."""
    try:
        _manager(hass)
    except DeferredActionsError as err:
        connection.send_error(msg["id"], err.code, str(err))
        return
    connection.send_result(msg["id"])

    @callback
    def push(event):
        if connection.user and connection.user.is_active and connection.user.is_admin:
            connection.send_message(websocket_api.event_message(msg["id"], event))

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(hass, SIGNAL_PANEL, push)


def async_register_websocket_commands(hass: HomeAssistant) -> None:
    """Register all commands once."""
    marker = f"_{DOMAIN}_websocket_registered"
    if hass.data.get(marker):
        return
    for operation in COMMANDS:
        websocket_api.async_register_command(hass, _make_handler(operation))
    websocket_api.async_register_command(hass, websocket_subscribe)
    hass.data[marker] = True

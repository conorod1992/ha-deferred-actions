"""Deferred Actions integration setup."""

from __future__ import annotations

import logging
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from homeassistant.components import frontend
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HassJob, HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.start import async_at_started
from homeassistant.loader import async_get_integration

from .const import (
    CONF_PANEL_ENABLED,
    DEFAULT_OPTIONS,
    DOMAIN,
    HISTORY_CLEANUP_INTERVAL,
    PANEL_COMPONENT,
    PANEL_JS_URL,
    PANEL_URL,
    PLATFORMS,
    SIGNAL_PANEL,
)
from .manager import DeferredActionsManager
from .services import async_register_services, async_unregister_services
from .websocket import async_register_websocket_commands

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
_LOGGER = logging.getLogger(__name__)


@dataclass(slots=True)
class DeferredActionsRuntimeData:
    manager: DeferredActionsManager
    panel_registered: bool = False


DeferredActionsConfigEntry = ConfigEntry[DeferredActionsRuntimeData]


async def async_setup_entry(hass: HomeAssistant, entry: DeferredActionsConfigEntry) -> bool:
    """Set up Deferred Actions from a config entry."""
    manager = DeferredActionsManager(hass, dict(entry.options))
    runtime = DeferredActionsRuntimeData(manager=manager)
    entry.runtime_data = runtime
    unsubscribers = []
    cleanup_running = False
    platforms_started = False
    services_started = False

    async def _async_periodic_cleanup(_now) -> None:
        nonlocal cleanup_running
        if cleanup_running:
            return
        cleanup_running = True
        try:
            await manager.async_cleanup_history()
        finally:
            cleanup_running = False

    try:
        await manager.async_initialize()
        unsubscribers.append(hass.async_add_shutdown_job(HassJob(manager.async_shutdown)))
        services_started = True
        await async_register_services(hass)
        async_register_websocket_commands(hass)
        unsubscribers.append(
            async_track_time_interval(hass, _async_periodic_cleanup, HISTORY_CLEANUP_INTERVAL)
        )
        unsubscribers.append(entry.add_update_listener(_async_options_updated))

        options = {**DEFAULT_OPTIONS, **entry.options}
        if options[CONF_PANEL_ENABLED]:
            static_marker = "_deferred_actions_static_registered"
            if not hass.data.get(static_marker):
                frontend_dir = Path(__file__).parent / "frontend"
                await hass.http.async_register_static_paths(
                    [StaticPathConfig("/deferred_actions_frontend", str(frontend_dir), False)]
                )
                hass.data[static_marker] = True
            integration = await async_get_integration(hass, DOMAIN)
            frontend.async_register_built_in_panel(
                hass,
                component_name="custom",
                sidebar_title="Deferred Actions",
                sidebar_icon="mdi:calendar-clock",
                frontend_url_path=PANEL_URL,
                config={
                    "_panel_custom": {
                        "name": PANEL_COMPONENT,
                        "module_url": f"{PANEL_JS_URL}?v={integration.version}",
                        "embed_iframe": False,
                        "trust_external": False,
                    }
                },
                require_admin=True,
            )
            runtime.panel_registered = True

        platforms_started = True
        await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
        unsubscribers.append(async_at_started(hass, manager.async_activate))
    except BaseException:
        if platforms_started:
            try:
                await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
            except Exception:
                _LOGGER.exception("Error unloading Deferred Actions platforms after setup failure")
        for unsubscribe in reversed(unsubscribers):
            try:
                unsubscribe()
            except Exception:
                _LOGGER.exception("Error removing Deferred Actions setup callback")
        if runtime.panel_registered:
            try:
                frontend.async_remove_panel(hass, PANEL_URL)
            except Exception:
                _LOGGER.exception("Error removing Deferred Actions panel after setup failure")
        if services_started:
            try:
                await async_unregister_services(hass)
            except Exception:
                _LOGGER.exception(
                    "Error unregistering Deferred Actions services after setup failure"
                )
        try:
            await manager.async_unload(flush=False)
        except Exception:
            _LOGGER.exception("Error unloading Deferred Actions manager after setup failure")
        raise
    for unsubscribe in unsubscribers:
        entry.async_on_unload(unsubscribe)
    # A config entry reload can leave the authenticated transport connected.
    async_dispatcher_send(hass, SIGNAL_PANEL, {"event": "queue_reloaded"})
    return True


async def _async_options_updated(hass: HomeAssistant, entry: DeferredActionsConfigEntry) -> None:
    """Apply behavior options immediately; reload only when panel visibility changes."""
    entry.runtime_data.manager.update_options(dict(entry.options))
    await entry.runtime_data.manager.async_cleanup_history()
    desired = {**DEFAULT_OPTIONS, **entry.options}[CONF_PANEL_ENABLED]
    if desired != entry.runtime_data.panel_registered:
        await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: DeferredActionsConfigEntry) -> bool:
    """Unload the entry and all owned resources."""
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False
    try:
        manager_unloaded = await entry.runtime_data.manager.async_unload()
    except BaseException:
        await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
        raise
    if not manager_unloaded:
        await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
        return False
    if entry.runtime_data.panel_registered:
        frontend.async_remove_panel(hass, PANEL_URL)
    await async_unregister_services(hass)
    return True


async def async_setup(hass: HomeAssistant, config: dict[str, Any]) -> bool:
    """Allow discovery of the config-flow-only integration."""
    return True

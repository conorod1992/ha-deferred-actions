"""Run a disposable Home Assistant on loopback for browser and compatibility tests."""

from __future__ import annotations

import asyncio
import json
import logging
import os
import shutil
import socket
import sys
import tempfile
from datetime import timedelta
from pathlib import Path
from unittest.mock import patch

from homeassistant import bootstrap, loader
from homeassistant.auth.const import GROUP_ID_ADMIN, GROUP_ID_READ_ONLY
from homeassistant.components import http
from homeassistant.components.onboarding import STEPS, STORAGE_VERSION
from homeassistant.config_entries import SOURCE_USER
from homeassistant.const import __version__
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er

ROOT = Path(__file__).resolve().parents[1]
DOMAIN = "deferred_actions"


def prepare(profile: Path, *, source: Path = ROOT) -> int:
    """Only create a test config within a fresh private directory."""
    if profile.parent != Path(tempfile.gettempdir()) or not profile.name.startswith("deferred-ha-"):
        raise ValueError("Expected a disposable HA profile")
    marker = profile / ".test-port"
    if marker.is_file():
        return int(marker.read_text())
    if any(profile.iterdir()):
        raise ValueError("Test config must be empty")
    shutil.copytree(source / "custom_components" / DOMAIN, profile / "custom_components" / DOMAIN)
    # A namespace package can resolve to the checkout after older versions
    # of HA remove the profile directory from sys.path during discovery.
    (profile / "custom_components" / "__init__.py").touch()
    probe = profile / "custom_components" / "probe"
    probe.mkdir()
    (probe / "__init__.py").touch()
    (probe / "manifest.json").write_text(
        json.dumps(
            {"domain": "probe", "name": "Recording probe", "version": "1.0.0", "requirements": []}
        )
    )
    (probe / "services.yaml").write_text(
        "record:\n  name: Record\n  description: Record test data.\n"
    )
    (profile / ".storage").mkdir()
    (profile / ".storage/onboarding").write_text(
        json.dumps(
            {
                "version": STORAGE_VERSION,
                "minor_version": 1,
                "key": "onboarding",
                "data": {"done": list(STEPS)},
            }
        )
    )
    (profile / "configuration.yaml").touch()
    marker.write_text("0")
    return 0


async def boot(profile: Path, port: int, *, before_start=None):
    """Hold the loopback socket until HA takes ownership, even in parallel CI."""
    loop = asyncio.get_running_loop()
    create_server = loop.create_server
    with socket.socket() as reserved:
        # A browser restart needs to rebind the same port after disconnecting.
        reserved.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        reserved.bind(("127.0.0.1", port))
        reserved.listen()
        selected = reserved.getsockname()[1]
        (profile / ".test-port").write_text(str(selected))

        async def loopback_only(factory, host, port, **kwargs):
            if port != selected or host not in (["127.0.0.1"], "127.0.0.1"):
                raise AssertionError("Unexpected server address in the isolated HA test")
            return await create_server(factory, sock=reserved.dup(), **kwargs)

        with patch.object(loop, "create_server", loopback_only):
            hass = HomeAssistant(str(profile))
            try:
                return await _boot_reserved(hass, selected, before_start)
            except BaseException:
                await hass.async_stop()
                raise


async def _boot_reserved(hass: HomeAssistant, port: int, before_start):
    loader.async_setup(hass)
    hass.config.skip_pip = True
    config = {
        "homeassistant": {
            "name": "Deferred Actions Lab",
            "latitude": 53.35,
            "longitude": -6.26,
            "elevation": 1,
            "unit_system": "metric",
            "time_zone": "Europe/Dublin",
            "country": "IE",
        },
        "http": {"server_host": ["127.0.0.1"], "server_port": port},
        "frontend": {},
        "recorder": {},
        "logbook": {},
        "automation": [],
        "script": {},
        "switch": [],
        "input_boolean": {"paired": {"initial": False}},
    }
    assert await bootstrap.async_from_config_dict(config, hass) is hass
    if before_start is not None:
        await before_start(hass)
    await hass.async_start()
    await hass.async_block_till_done()
    assert {"frontend", "recorder", "logbook"} <= hass.config.components
    # Some HA versions require confirmation of the initial test HTTP settings.
    # Check that our isolated loopback port is listening before keeping them.
    reader, writer = await asyncio.open_connection("127.0.0.1", port)
    try:
        # Complete a request before shutdown so the peer has drained its
        # transport too, even on a short seed or rollback boot.
        writer.write(b"GET / HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n")
        await writer.drain()
        async with asyncio.timeout(10):
            response = await reader.read()
        assert response.startswith(b"HTTP/1.1 200"), response[:80]
    finally:
        writer.close()
        await writer.wait_closed()
    if hasattr(http, "async_get_and_load_store"):
        store = await http.async_get_and_load_store(hass)
        if store.pending:
            await store.async_promote_pending()
    if not hass.config_entries.async_entries(DOMAIN):
        result = await hass.config_entries.flow.async_init(
            DOMAIN, context={"source": SOURCE_USER}, data={}
        )
        assert result["type"] == "create_entry", result["type"]
    await hass.async_block_till_done()
    [entry] = hass.config_entries.async_entries(DOMAIN)
    assert entry.runtime_data.manager.available, entry.state
    module = sys.modules[f"custom_components.{DOMAIN}"]
    expected = Path(hass.config.path("custom_components", DOMAIN, "__init__.py"))
    assert Path(module.__file__) == expected, "Wrong integration under test"
    areas = ar.async_get(hass)
    area = areas.async_get_area_by_name("Kitchen") or areas.async_create("Kitchen")
    devices = dr.async_get(hass)
    device = devices.async_get_or_create(
        config_entry_id=entry.entry_id,
        identifiers={("probe", "heater")},
        name="Kitchen heater",
        manufacturer="Test lab",
    )
    devices.async_update_device(device.id, area_id=area.id)
    entity = er.async_get(hass).async_get_or_create(
        "switch",
        "probe",
        "heater",
        suggested_object_id="heater",
        original_name="Heater relay",
        device_id=device.id,
    )
    hass.states.async_set(entity.entity_id, "off", {"friendly_name": "Heater relay"})
    calls = []

    @callback
    def record(call):
        calls.append(dict(call.data))

    @callback
    def change(call):
        target = call.data["entity_id"]
        if "switch.spare" in ([target] if isinstance(target, str) else target):
            hass.states.async_set("switch.spare", call.service.removeprefix("turn_"))
        if entity.entity_id in ([target] if isinstance(target, str) else target):
            hass.states.async_set(
                entity.entity_id,
                "on" if call.service == "turn_on" else "off",
                {"friendly_name": "Heater relay"},
                context=call.context,
            )

    # Load the probe before registering its action, as HA does for normal
    # integrations. 2024.12 zips the set of requested domains with YAML files
    # in loader order and can misassign descriptions for an uncached domain.
    await loader.async_get_integration(hass, "probe")
    hass.services.async_register("probe", "record", record)
    hass.services.async_register("switch", "turn_on", change)
    hass.services.async_register("switch", "turn_off", change)
    # Keep the simulated valve out of the kitchen area used by relay tests.
    attrs = {"friendly_name": "Garden valve", "supported_features": 3}
    hass.states.async_set("valve.garden", "closed", attrs)

    @callback
    def move_valve(call):
        assert call.data["entity_id"] == ["valve.garden"]
        hass.states.async_set(
            "valve.garden", "open" if call.service == "open_valve" else "closed", attrs
        )

    hass.services.async_register("valve", "open_valve", move_valve)
    hass.services.async_register("valve", "close_valve", move_valve)
    return hass, entry, calls


async def session(hass, port):
    url = f"http://127.0.0.1:{port}"
    users = {u.name: u for u in await hass.auth.async_get_users()}
    tokens = {}
    for name, group in (("admin", GROUP_ID_ADMIN), ("restricted", GROUP_ID_READ_ONLY)):
        user = users.get(name) or await hass.auth.async_create_user(name, group_ids=[group])
        refresh = await hass.auth.async_create_refresh_token(
            user, client_id=f"{url}/", access_token_expiration=timedelta(hours=1)
        )
        tokens[name] = hass.auth.async_create_access_token(refresh)
    return {"url": url, "tokens": tokens, "version": __version__}


async def serve(profile: Path, port: int):
    hass, entry, _ = await boot(profile, port)
    try:
        # A non-default setting makes accidental client overrides observable.
        entry.runtime_data.manager.update_options({"default_conflict_mode": "reject_same_key"})
        if os.environ.get("HA_RESTART_PROBE"):
            await hass.services.async_call(
                DOMAIN,
                "create",
                {
                    "name": "Added while offline",
                    "delay": "01:00:00",
                    "sequence": {"action": "probe.record"},
                },
                blocking=True,
            )
        # Dedicated pipe to the Playwright worker. Do not log access tokens.
        with os.fdopen(3, "w") as pipe:
            json.dump(await session(hass, prepare(profile)), pipe)
        await hass.async_add_executor_job(sys.stdin.readline)
    finally:
        await hass.async_stop()


if __name__ == "__main__":
    logging.basicConfig(level=logging.WARNING)
    path = Path(sys.argv[1]).resolve()
    asyncio.run(serve(path, prepare(path)))

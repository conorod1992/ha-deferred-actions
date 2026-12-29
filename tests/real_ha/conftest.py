"""Exercise Home Assistant's real config entry, storage, and action pipeline."""

from pathlib import Path
from unittest.mock import patch

import pytest
from homeassistant.components.http import HomeAssistantHTTP
from homeassistant.config_entries import ConfigEntryState
from pytest_homeassistant_custom_component import common
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.deferred_actions.const import DOMAIN


@pytest.fixture
def hass_config_dir(tmp_path):
    """Use a fresh config directory, including .storage, for each test."""
    return str(tmp_path)


@pytest.fixture
def hass_storage(hass_config_dir, monkeypatch):
    """Disable the HA test plugin's implicit in-memory storage patch."""
    # The 2024.12 plugin predates the hass_config_dir fixture.
    monkeypatch.setattr(
        common, "get_test_config_dir", lambda *args: str(Path(hass_config_dir, *args))
    )
    return {}


@pytest.fixture
async def entry(hass):
    config = MockConfigEntry(domain=DOMAIN, title="Deferred Actions", data={})
    config.add_to_hass(hass)
    assert await hass.config_entries.async_setup(config.entry_id)
    await hass.async_block_till_done()
    assert config.state is ConfigEntryState.LOADED
    return config


@pytest.fixture
def recorded(hass):
    calls = []

    async def record(call):
        calls.append(call)

    hass.services.async_register("probe", "record", record)
    hass.states.async_set("switch.probe", "on")
    return calls


@pytest.fixture(autouse=True)
def isolate_legacy_http():
    """Older test plugins otherwise try to bind port 8123. WS uses aiohttp's test server."""
    if hasattr(HomeAssistantHTTP, "async_bind"):
        yield
    else:
        with patch.object(HomeAssistantHTTP, "start"):
            yield

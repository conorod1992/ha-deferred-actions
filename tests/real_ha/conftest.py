"""Exercise Home Assistant's real config entry, storage, and action pipeline."""

import pytest
from homeassistant.config_entries import ConfigEntryState
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.deferred_actions.const import DOMAIN


@pytest.fixture
def hass_config_dir(hass_tmp_config_dir):
    """Use a fresh config directory, including .storage, for each test."""
    return hass_tmp_config_dir


@pytest.fixture
def hass_storage():
    """Disable the HA test plugin's implicit in-memory storage patch."""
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

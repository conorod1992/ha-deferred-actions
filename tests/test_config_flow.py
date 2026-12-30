"""Config and options flow tests."""

import json
from pathlib import Path

import pytest
from homeassistant import config_entries
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.deferred_actions.const import DOMAIN


@pytest.fixture(autouse=True)
def mock_loaded_core_dependencies(hass) -> None:
    """Config-flow tests do not need to set up the full frontend stack."""
    hass.config.components.update({"frontend", "http", "websocket_api"})


async def test_config_flow(hass) -> None:
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )
    assert result["type"] == "form"
    result = await hass.config_entries.flow.async_configure(result["flow_id"], {})
    assert result["type"] == "create_entry"


async def test_single_instance(hass) -> None:
    MockConfigEntry(domain=DOMAIN, unique_id=DOMAIN).add_to_hass(hass)
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER}
    )
    assert result["type"] == "abort"
    assert result["reason"] == "already_configured"


async def test_options_flow(hass) -> None:
    entry = MockConfigEntry(domain=DOMAIN, unique_id=DOMAIN)
    entry.add_to_hass(hass)
    result = await hass.config_entries.options.async_init(entry.entry_id)
    labels = json.loads(
        await hass.async_add_executor_job(
            Path("custom_components/deferred_actions/translations/en.json").read_text, "utf-8"
        )
    )["selector"]
    for field in ("overdue_policy", "default_conflict_mode", "safe_allowed_domains"):
        config = result["data_schema"].schema[field].config
        options = labels[config["translation_key"]]["options"]
        assert set(options) == set(config["options"])
        assert all("_" not in label for label in options.values())
    result = await hass.config_entries.options.async_configure(
        result["flow_id"],
        {
            "overdue_policy": "skip",
            "overdue_grace_minutes": 20,
            "history_enabled": True,
            "logbook_names": True,
            "history_retention_days": 14,
            "maximum_history_records": 200,
            "default_conflict_mode": "keep_all",
            "frontend_panel_enabled": False,
            "safe_allowed_domains": ["light", "switch"],
            "safe_blocked_actions": ["light.toggle"],
        },
    )
    assert result["type"] == "create_entry"
    assert entry.options["overdue_policy"] == "skip"
    assert entry.options["logbook_names"] is True

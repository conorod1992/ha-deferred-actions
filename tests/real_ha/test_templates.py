"""Regression probes for HA schema conversion at save and execution time."""

from copy import deepcopy
from datetime import timedelta

import pytest
import yaml
from homeassistant.exceptions import ServiceValidationError
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util

from custom_components.deferred_actions.const import DOMAIN


async def call(hass, operation, **data):
    result = await hass.services.async_call(
        DOMAIN, operation, data, blocking=True, return_response=True
    )
    return result["job"]


async def test_nested_templates_time_and_queued_variables_survive_reload(hass, entry, recorded):
    now = dt_util.now()
    # Test a window crossing midnight if the test time lies near midnight.
    conditions = [
        {
            "condition": "time",
            "after": (now - timedelta(hours=1)).strftime("%H:%M:%S"),
            "before": (now + timedelta(hours=1)).strftime("%H:%M:%S"),
        },
        {
            "condition": "template",
            "value_template": "{{ deferred_action.job_key == 'key' and is_state('switch.probe','off') }}",
        },
    ]
    sequence = [
        {"variables": {"answer": "{{ 2 + 3 }}"}},
        {"delay": {"milliseconds": 1}},
        {
            "choose": [
                {
                    "conditions": [
                        {"condition": "state", "entity_id": "switch.probe", "state": "off"}
                    ],
                    "sequence": [
                        {
                            "action": "probe.record",
                            "data": {
                                "answer": "{{ answer }}",
                                "title": "{{ deferred_action.name }}",
                                "value": "{{ states('sensor.test') }}",
                            },
                        }
                    ],
                }
            ]
        },
    ]
    expected = deepcopy(sequence)
    job = await call(
        hass,
        "create",
        name="Runtime",
        delay={"minutes": 10},
        sequence=sequence,
        conditions=conditions,
        job_key="key",
    )
    assert sequence == job["sequence"] == expected
    assert job["conditions"] == conditions
    assert await hass.config_entries.async_reload(entry.entry_id)
    hass.states.async_set("switch.probe", "off")
    hass.states.async_set("sensor.test", "changed")
    result = await call(hass, "execute_now", job_id=job["id"])
    assert result["status"] == "completed", result
    assert recorded[0].data == {"answer": 5, "title": "Runtime", "value": "changed"}
    assert result["sequence"] == expected


async def test_time_condition_crosses_midnight(hass, entry, recorded, freezer):
    await hass.config.async_set_time_zone("UTC")
    freezer.move_to("2026-01-04T23:50:00Z")
    config = {
        "name": "Evening",
        "delay": {"days": 2},
        "sequence": [{"action": "probe.record"}],
        "conditions": [{"condition": "time", "after": "22:00:00", "before": "02:00:00"}],
    }
    for hour, status in [(23, "completed"), (1, "completed"), (15, "skipped")]:
        freezer.move_to(f"2026-01-05T{hour:02d}:30:00Z")
        job = await call(hass, "create", **config)
        result = await call(hass, "execute_now", job_id=job["id"])
        assert result["status"] == status
    assert len(recorded) == 2


async def test_reject_invalid_actions_and_conditions_before_commit(hass, entry, recorded):
    good = {"name": "Good", "delay": {"minutes": 10}, "sequence": [{"action": "probe.record"}]}
    job = await call(hass, "create", **good)
    for invalid in (
        {"sequence": [{"action": "probe.record", "targte": {"entity_id": "switch.probe"}}]},
        {"conditions": [{"condition": "time", "aftre": "13:00:00"}]},
        {"sequence": [{"action": "probe.record", "data": {"bad": "{{ missing"}}]},
    ):
        with pytest.raises(ServiceValidationError):
            await call(hass, "create", **{**good, **invalid})
        with pytest.raises(ServiceValidationError):
            await call(hass, "update", job_id=job["id"], **invalid)
    assert len(entry.runtime_data.manager.jobs) == 1
    assert (await call(hass, "get", job_id=job["id"]))["revision"] == 1
    with pytest.raises(ServiceValidationError):
        await call(
            hass,
            "run_for",
            duration={"minutes": 5},
            start_sequence=good["sequence"],
            end_sequence=[{"action": "probe.record", "targte": {}}],
        )
    assert not recorded


async def test_run_for_recompiles_both_halves(hass, entry, recorded):
    sequence = [{"action": "probe.record", "data": {"state": "{{ states('switch.probe') }}"}}]
    job = await call(
        hass, "run_for", duration={"minutes": 1}, start_sequence=sequence, end_sequence=sequence
    )
    assert job["sequence"] == sequence
    hass.states.async_set("switch.probe", "off")
    await call(hass, "execute_now", job_id=job["id"])
    assert [c.data["state"] for c in recorded] == ["on", "off"]


async def test_automation_raw_block_delays_rendering(hass, entry, recorded):
    config = yaml.safe_load("""
automation:
  - alias: Save template for later
    trigger:
      - platform: event
        event_type: probe_requested
    action:
      - action: deferred_actions.create
        data:
          name: Runtime check
          delay:
            minutes: 5
          conditions:
            - condition: template
              value_template: "{% raw %}{{ is_state('switch.probe', 'off') }}{% endraw %}"
          sequence:
            - action: probe.record
""")
    assert await async_setup_component(hass, "automation", config)
    await hass.async_block_till_done()
    hass.bus.async_fire("probe_requested")
    await hass.async_block_till_done()
    (job,) = entry.runtime_data.manager.jobs.values()
    assert job.conditions[0]["value_template"] == "{{ is_state('switch.probe', 'off') }}"
    hass.states.async_set("switch.probe", "off")
    assert (await call(hass, "execute_now", job_id=job.id))["status"] == "completed"
    assert len(recorded) == 1


@pytest.mark.parametrize("enabled", [False, "false"])
async def test_disabled_sequence_is_skipped(hass, entry, recorded, enabled):
    job = await call(
        hass,
        "create",
        name="Disabled",
        delay="00:05:00",
        sequence=[{"action": "probe.record", "enabled": enabled}] * 2,
    )
    result = await call(hass, "execute_now", job_id=job["id"])
    assert result["status"] == "skipped"
    assert "disabled" in result["terminal_reason"].lower() and not recorded


async def test_quoted_enabled_still_checks_missing_entity(hass, entry, recorded):
    job = await call(
        hass,
        "create",
        name="Offline",
        delay="00:05:00",
        sequence={
            "action": "probe.record",
            "enabled": "true",
            "target": {"entity_id": "switch.absent"},
        },
    )
    result = await call(hass, "execute_now", job_id=job["id"])
    assert result["status"] == "failed" and not recorded


async def test_mixed_enabled_and_template_steps_keep_runtime_semantics(hass, entry, recorded):
    job = await call(
        hass,
        "create",
        name="Conditional step",
        delay="00:05:00",
        sequence=[
            {"action": "probe.record", "enabled": "off", "data": {"kind": "disabled"}},
            {
                "action": "probe.record",
                "enabled": "{{ 2 + 3 == 5 }}",
                "data": {"kind": "{{ states('switch.probe') }}"},
            },
        ],
    )
    assert job["sequence"][1]["enabled"] == "{{ 2 + 3 == 5 }}"
    hass.states.async_set("switch.probe", "off")
    outcome = await call(hass, "execute_now", job_id=job["id"])
    assert outcome["status"] == "completed"
    assert [call.data["kind"] for call in recorded] == ["off"]

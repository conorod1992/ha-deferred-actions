"""Check public selectors, clock strings and HA's configured time zone."""

import asyncio
from datetime import datetime, timedelta

import pytest
import voluptuous as vol
from homeassistant.exceptions import ServiceValidationError

from custom_components.deferred_actions.const import DOMAIN

CREATE = {
    "name": "Probe",
    "delay": "00:20:00",
    "sequence": {"action": "probe.record"},
    "job_key": "probe",
}


@pytest.fixture
def call(hass, entry, recorded):
    async def invoke(operation, **data):
        result = await hass.services.async_call(
            DOMAIN, operation, data, blocking=True, return_response=True
        )
        return result["job"]

    return invoke


async def test_active_beats_history_and_rename(call):
    first = await call("create", **CREATE)
    assert first["sequence"] == [CREATE["sequence"]]
    await call("cancel", job_key="probe")
    assert (await call("get", job_key="probe"))["id"] == first["id"]
    with pytest.raises(ServiceValidationError):
        await call("delete", job_key="probe")
    current = await call("create", **CREATE)
    assert (await call("get", job_key="probe"))["id"] == current["id"]
    paused = await call("pause", job_key="probe")
    assert paused["status"] == "paused"
    await call("resume", job_key="probe")
    shifted = await call("extend", job_key="probe", duration="-00:05:00")
    assert datetime.fromisoformat(shifted["execute_at"]) == datetime.fromisoformat(
        current["execute_at"]
    ) - timedelta(minutes=5)
    renamed = await call(
        "update", lookup_job_key="probe", job_key="new", sequence={"action": "probe.record"}
    )
    assert renamed["job_key"] == "new"
    assert (await call("execute_now", job_key="new"))["status"] == "completed"
    assert (await call("delete", job_id=first["id"]))["deleted"]["id"] == first["id"]


async def test_no_guessing_or_empty_selectors(call):
    first = await call("create", **CREATE, conflict_mode="keep_all")
    await call("create", **CREATE, conflict_mode="keep_all")
    for selector in (
        {"job_key": "probe"},
        {},
        {"job_key": " "},
        {"job_key": "probe", "job_id": first["id"]},
    ):
        for command in ("get", "cancel"):
            with pytest.raises((ServiceValidationError, vol.Invalid)):
                await call(command, **selector)
    assert (await call("get", job_id=first["id"]))["status"] == "pending"


async def test_revision_is_checked_inside_lock(call):
    first = await call("create", **CREATE)
    results = await asyncio.gather(
        *(
            call(
                "snooze", job_key="probe", duration="00:04:00", expected_revision=first["revision"]
            )
            for _ in range(2)
        ),
        return_exceptions=True,
    )
    assert sum(isinstance(result, ServiceValidationError) for result in results) == 1
    assert (await call("get", job_key="probe"))["revision"] == first["revision"] + 1
    await call("cancel", job_id=first["id"])
    replacement = await call("create", **CREATE)
    with pytest.raises(ServiceValidationError):
        await call("cancel", job_id=first["id"], expected_revision=first["revision"])
    assert (await call("get", job_key="probe"))["id"] == replacement["id"]


async def test_websocket_shorthand_and_validation(hass, entry, recorded, hass_ws_client):
    client = await hass_ws_client(hass)
    for index, (command, data) in enumerate(
        (
            ("create", {**CREATE, "conditions": "{{ true }}"}),
            ("snooze", {"job_key": "probe", "duration": "00:10:00"}),
            ("cancel", {"job_id": "x", "job_key": "probe"}),
            ("list", {"limit": None}),
        ),
        1,
    ):
        await client.send_json({"id": index, "type": f"{DOMAIN}/{command}", "data": data})
        response = await client.receive_json()
        assert response["success"] is (index != 3), response
        if index == 4:
            assert response["result"]["count"] == 1


async def test_ha_clock_gap_and_fold(call, hass, freezer):
    freezer.move_to("2026-01-05T00:00:00+00:00")
    await hass.config.async_set_time_zone("Europe/Dublin")
    data = {k: v for k, v in CREATE.items() if k != "delay"}
    for at in ("2026-03-29T01:30:00", "2026-10-25T01:30:00", "2026-06-05"):
        with pytest.raises(ServiceValidationError):
            await call("create", **data, execute_at=at)
    job = await call(
        "create", **data, execute_at="2026-06-01T10:30", valid_until="2026-11-01T12:00"
    )
    assert job["execute_at"] == "2026-06-01T09:30:00Z"
    assert job["valid_until"] == "2026-11-01T12:00:00Z"
    for offset, hour in (("+01:00", "00"), ("+00:00", "01")):
        result = await call(
            "reschedule", job_key="probe", execute_at=f"2026-10-25T01:30:00{offset}"
        )
        assert result["execute_at"] == f"2026-10-25T{hour}:30:00Z"


async def test_clock_duration_rejects_bad_fields(call):
    for delay in ("-00:01:00", "00:60:00", "1:30", "00:01:60", "00:00:00"):
        with pytest.raises((ServiceValidationError, vol.Invalid)):
            await call("create", **{**CREATE, "delay": delay})


async def test_atomic_time_and_expiry_edits(call, hass, freezer, entry):
    freezer.move_to("2026-01-05T00:00:00+00:00")
    await hass.config.async_set_time_zone("Europe/Dublin")
    initial = await call("create", **CREATE, description="original", valid_until="2026-01-05T01:00")
    selector = {"job_id": initial["id"], "expected_revision": initial["revision"]}
    for change in (
        {"execute_at": "2026-01-05T01:00"},
        {"execute_at": "2026-01-05T02:00", "valid_until": "2026-01-05T01:20"},
        {"execute_at": "2026-10-25T01:15", "valid_until": None},
        {"delay": "00:30:00", "execute_at": "2026-01-05T00:40"},
    ):
        with pytest.raises(ServiceValidationError):
            await call("update", **selector, **change, description="discard this")
        unchanged = await call("get", job_id=initial["id"])
        assert unchanged["revision"] == initial["revision"]
        assert unchanged["description"] == "original"
    changed = await call(
        "update",
        **selector,
        execute_at="2026-01-05T01:15",
        valid_until="2026-01-05T01:30",
        job_key=None,
        description=None,
    )
    assert changed["revision"] == initial["revision"] + 1
    assert changed["execute_at"] == "2026-01-05T01:15:00Z"
    assert changed["valid_until"] == "2026-01-05T01:30:00Z"
    assert changed.get("description") is None and changed.get("job_key") is None
    with pytest.raises(ServiceValidationError):
        await call("update", **selector, delay="00:08:00")
    await hass.config_entries.async_reload(entry.entry_id)
    fresh = await call("get", job_id=initial["id"])
    assert fresh["execute_at"] == changed["execute_at"]
    assert fresh["valid_until"] == changed["valid_until"]
    assert fresh.get("description") is None and fresh.get("job_key") is None


@pytest.mark.parametrize("value", [True, 1.9, "1.5", "0_1", 0])
async def test_invalid_revision_never_matches_an_integer_revision(call, value):
    original = await call("create", **CREATE)
    with pytest.raises((ServiceValidationError, vol.Invalid)):
        await call("cancel", job_id=original["id"], expected_revision=value)
    assert (await call("get", job_key="probe"))["status"] == "pending"


@pytest.mark.parametrize("value", [1.0, "1"])
async def test_whole_revisions_from_the_ha_picker_and_templates(call, value):
    original = await call("create", **CREATE)
    result = await call("cancel", job_id=original["id"], expected_revision=value)
    assert result["status"] == "cancelled"


@pytest.mark.parametrize(
    "duration", [{"minutes": True}, {"hours": False, "minutes": 2}, {"minutes": "inf"}]
)
async def test_invalid_duration_types_do_not_create_timers(call, duration):
    with pytest.raises((ServiceValidationError, vol.Invalid)):
        await call("create", **{**CREATE, "delay": duration})


@pytest.mark.parametrize(
    "operation,filters",
    [
        ("cancel_all", {"statuses": [], "tag": "protected"}),
        ("delete_history", {"statuses": ["cancelled"], "before": ""}),
        ("delete_history", {"statuses": [], "before": "2099-12-01T10:00:00Z"}),
    ],
)
async def test_empty_bulk_filter_does_not_broaden_a_mutation(hass, entry, call, operation, filters):
    original = await call("create", **CREATE, tags=["protected"])
    if operation == "delete_history":
        original = await call("cancel", job_id=original["id"])
    with pytest.raises((ServiceValidationError, vol.Invalid)):
        await hass.services.async_call(
            DOMAIN, operation, {"confirm_bulk": True, **filters}, blocking=True
        )
    assert (await call("get", job_id=original["id"]))["status"] == original["status"]


@pytest.mark.parametrize("cutoff", [False, True])
async def test_last_utc_hour_round_trips_when_local_year_would_overflow(call, hass, entry, cutoff):
    await hass.config.async_set_time_zone("Pacific/Kiritimati")
    data = {k: v for k, v in CREATE.items() if k != "delay"}
    last = "9999-12-31T23:59:59Z"
    field = "valid_until" if cutoff else "execute_at"
    if cutoff:
        data["delay"] = "01:00:00"
    job = await call("create", **data, **{field: last})
    assert job[field] == last
    assert datetime.fromisoformat(job[field + "_local"]) == datetime.fromisoformat(last)
    assert entry.runtime_data.manager.summary()["next_job_id"] == job["id"]
    assert await hass.config_entries.async_reload(entry.entry_id)
    assert (await call("get", job_id=job["id"]))[field] == last
    assert (await call("cancel", job_id=job["id"]))["status"] == "cancelled"

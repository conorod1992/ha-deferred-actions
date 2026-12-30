"""Focused storage quarantine tests."""

import json
from datetime import UTC, datetime
from pathlib import Path
from unittest.mock import patch

import pytest
from homeassistant.exceptions import ConfigEntryNotReady

from custom_components.deferred_actions.const import STORAGE_KEY, STORAGE_MINOR_VERSION
from custom_components.deferred_actions.diagnostics import async_get_config_entry_diagnostics
from custom_components.deferred_actions.manager import DeferredActionsManager
from custom_components.deferred_actions.models import DeferredJob, InvalidActionError, StorageError
from custom_components.deferred_actions.storage import DeferredActionsStorage


def _valid_record() -> dict:
    now = datetime(2026, 8, 26, 12, tzinfo=UTC)
    return DeferredJob(
        id="valid",
        name="Valid job",
        execute_at=now,
        sequence=[{"action": "light.turn_off"}],
        created_at=now,
        modified_at=now,
    ).to_storage()


async def test_invalid_record_survives_save_and_restart(hass) -> None:
    invalid = {"id": "broken", "name": "Broken", "sequence": "not-a-list"}
    first = DeferredActionsStorage(hass)
    path = Path(first._store.path)
    await hass.async_add_executor_job(_write_store, path, [_valid_record(), invalid])
    jobs, diagnostics = await first.async_load()
    assert list(jobs) == ["valid"]
    assert len(diagnostics) == 1
    assert diagnostics[0]["record_id"] == "broken"
    await first.async_save(jobs)
    saved = json.loads(await hass.async_add_executor_job(path.read_bytes))
    assert saved["data"]["jobs"][1] == invalid
    second = DeferredActionsStorage(hass)
    restarted_jobs, restarted_diagnostics = await second.async_load()
    assert list(restarted_jobs) == ["valid"]
    assert restarted_diagnostics[0]["record_id"] == "broken"


def _write_store(path, jobs, minor=STORAGE_MINOR_VERSION):
    path.parent.mkdir(exist_ok=True)
    data = {
        "key": STORAGE_KEY,
        "version": 1,
        "minor_version": minor,
        "data": {"schema_version": 1, "jobs": jobs},
    }
    path.write_text(json.dumps(data))
    return path.read_bytes()


@pytest.mark.parametrize(
    "contents",
    [
        b"",
        b"{",
        b"null",
        b"{}",
        b"[]",
        b'{"key":"deferred_actions.jobs","version":1,"data":{"jobs":{}}}',
        b'{"key":"deferred_actions.jobs","version":1,"data":{}}',
        b'{"key":"deferred_actions.jobs","version":true,"data":{"jobs":[]}}',
        b'{"key":"deferred_actions.jobs","version":1,"data":{"schema_version":true,"jobs":[]}}',
        b'{"key":"deferred_actions.jobs","version":1,"data":{"jobs":[{}],"jobs":[]}}',
        b'{"key":"deferred_actions.jobs","version":1,"data":{"jobs":[NaN]}}',
        b'{"key":"deferred_actions.jobs","version":1,"data":{"jobs":[1e9999]}}',
        b'{"key":"deferred_actions.jobs","version":2,"data":{"jobs":[]}}',
        b'{"key":"deferred_actions.jobs","version":1,"minor_version":99,"data":{"jobs":[]}}',
    ],
)
async def test_bad_store_never_flushed(hass, contents):
    manager = DeferredActionsManager(hass, {})
    path = Path(manager._storage._store.path)
    await hass.async_add_executor_job(_write_store, path, [])
    await hass.async_add_executor_job(path.write_bytes, contents)
    with pytest.raises(ConfigEntryNotReady):
        await manager.async_initialize()
    assert await manager.async_unload()
    with pytest.raises(RuntimeError, match="uninitialized"):
        await manager._storage.async_save({})
    assert not manager.scheduler_active
    assert await hass.async_add_executor_job(path.read_bytes) == contents


async def test_transient_read_failure_and_setup_retry(hass):
    manager = DeferredActionsManager(hass, {})
    path = Path(manager._storage._store.path)
    record = _valid_record()
    record["status"] = "paused"
    original = await hass.async_add_executor_job(_write_store, path, [record])
    with (
        patch(
            "custom_components.deferred_actions.storage._read_queue", side_effect=PermissionError
        ),
        pytest.raises(ConfigEntryNotReady),
    ):
        await manager.async_initialize()
    assert await manager.async_unload(flush=False)
    assert await hass.async_add_executor_job(path.read_bytes) == original
    replacement = DeferredActionsManager(hass, {})
    await replacement.async_initialize()
    assert list(replacement.jobs) == ["valid"]
    await replacement.async_unload()


async def test_duplicate_ids_retained_without_running_and_backup_preserved(hass):
    store = DeferredActionsStorage(hass)
    path = Path(store._store.path)
    rows = [_valid_record(), _valid_record()]
    original = await hass.async_add_executor_job(_write_store, path, rows, 1)
    jobs, invalid = await store.async_load()
    assert not jobs and len(invalid) == 2
    await store.async_save(jobs)
    assert json.loads(await hass.async_add_executor_job(path.read_bytes))["data"]["jobs"] == rows
    backup = path.with_name(f"{path.name}.v1.1.bak")
    assert await hass.async_add_executor_job(backup.read_bytes) == original


async def test_reupgrade_keeps_every_distinct_private_backup(hass, freezer):
    path = Path(DeferredActionsStorage(hass)._store.path)
    originals = set()
    for name in ("Original", "Changed", "Changed again", "Changed"):
        row = {**_valid_record(), "name": name}
        originals.add(await hass.async_add_executor_job(_write_store, path, [row], 3))
        jobs, rejected = await DeferredActionsStorage(hass).async_load()
        assert not rejected and jobs["valid"].name == name

    def snapshots():
        files = list(path.parent.glob(f"{path.name}.v1.3*.bak"))
        assert len(files) == 3 and all(not f.stat().st_mode & 0o077 for f in files)
        return {f.read_bytes() for f in files}

    assert await hass.async_add_executor_job(snapshots) == originals


async def test_unreadable_historical_backup_does_not_block_a_new_copy(hass, monkeypatch):
    store = DeferredActionsStorage(hass)
    path = Path(store._store.path)
    original = await hass.async_add_executor_job(_write_store, path, [_valid_record()], 3)
    old = path.with_name(f"{path.name}.v1.3.bak")
    previous = b"-" * len(original)
    await hass.async_add_executor_job(old.write_bytes, previous)
    read = Path.read_bytes

    def deny_previous(file):
        if file == old:
            raise PermissionError
        return read(file)

    monkeypatch.setattr(Path, "read_bytes", deny_previous)
    jobs, rejected = await store.async_load()
    assert not rejected and "valid" in jobs
    assert await hass.async_add_executor_job(read, old) == previous
    [copy] = await hass.async_add_executor_job(lambda: list(path.parent.glob("*.v1.3.*.bak")))
    assert await hass.async_add_executor_job(read, copy) == original


async def test_backup_failure_preserves_downgraded_queue(hass):
    store = DeferredActionsStorage(hass)
    path = Path(store._store.path)
    original = await hass.async_add_executor_job(_write_store, path, [_valid_record()], 3)
    with patch("os.fsync", side_effect=OSError("disk full")), pytest.raises(ConfigEntryNotReady):
        await store.async_load()
    assert await hass.async_add_executor_job(path.read_bytes) == original
    backup = path.with_name(f"{path.name}.v1.3.bak")
    assert not await hass.async_add_executor_job(backup.exists)
    await store.async_load()
    assert await hass.async_add_executor_job(backup.read_bytes) == original


async def test_upgrade_v181_rebuilds_indexes_preserves_input_and_quarantine(hass):
    store = DeferredActionsStorage(hass)
    path = Path(store._store.path)
    target = "Switch.Kitchen, switch.hall"
    template = "{{ is_state('switch.probe', 'on') }}"
    row = {
        **_valid_record(),
        "status": "paused",
        "target_entities": [target],
        "explicit_target_entities": ["SWITCH.Manual", "switch.manual"],
        "sequence": [
            {
                "action": "switch.turn_off",
                "target": {"entity_id": target},
                "data": {"message": "Switch.Kitchen, switch.hall"},
            }
        ],
        "conditions": [
            template,
            {"condition": "state", "entity_id": "SWITCH.PROBE", "state": "on"},
        ],
    }
    bad = {"id": "bad", "secret": "must not appear in diagnostics"}
    original = await hass.async_add_executor_job(_write_store, path, [row, bad], 3)
    for _ in range(2):
        manager = DeferredActionsManager(hass, {})
        await manager.async_initialize()
        restored = manager.jobs["valid"]
        assert restored.conditions[0] == {"condition": "template", "value_template": template}
        assert restored.sequence == row["sequence"]
        assert restored.target_entities == ["switch.kitchen", "switch.hall", "switch.manual"]
        assert restored.condition_entities == ["switch.probe"]
        assert manager.summary()["invalid_records"] == 1
        assert "secret" not in str(manager.invalid_records)
        assert await manager.async_unload()
    saved = json.loads(await hass.async_add_executor_job(path.read_bytes))
    assert saved["minor_version"] == STORAGE_MINOR_VERSION
    assert saved["data"]["jobs"][-1] == bad
    backup = path.with_name(f"{path.name}.v1.3.bak")
    assert await hass.async_add_executor_job(backup.read_bytes) == original


async def test_create_and_update_with_mixed_case_and_csv(hass, entry, recorded):
    manager = entry.runtime_data.manager
    job = await manager.async_create(
        name="Multi",
        delay={"minutes": 5},
        sequence=[
            {"action": "probe.record", "target": {"entity_id": "Switch.PROBE, switch.second"}}
        ],
        conditions=["{{ is_state('switch.probe','on') }}"],
        target_entities=["switch.SECOND, switch.Extra"],
    )
    assert job["target_entities"] == ["switch.probe", "switch.second", "switch.extra"]
    assert job["conditions"][0]["condition"] == "template"
    await manager.async_update(job["id"], target_entities=["switch.PROBE"])
    assert await hass.config_entries.async_reload(entry.entry_id)
    manager = entry.runtime_data.manager
    assert manager.jobs[job["id"]].target_entities == ["switch.probe", "switch.second"]
    hass.states.async_set("switch.second", "off")
    result = await manager.async_execute_now(job["id"])
    assert result["status"] == "completed", result["last_error"]
    assert recorded[0].data["entity_id"] == ["switch.probe", "switch.second"]


async def test_failed_entry_load_has_no_live_resources_to_dispose(hass, entry, recorded, caplog):
    """Retry a full HA entry setup without removing unregistered services or platforms."""
    manager = entry.runtime_data.manager
    job = await manager.async_create(
        name="Original", sequence=[{"action": "probe.record"}], delay={"hours": 1}
    )
    path = Path(manager._storage._store.path)
    before = await hass.async_add_executor_job(path.read_bytes)
    assert await hass.config_entries.async_unload(entry.entry_id)
    caplog.clear()
    with patch(
        "custom_components.deferred_actions.storage._read_queue", side_effect=PermissionError
    ):
        assert not await hass.config_entries.async_setup(entry.entry_id)
    assert "Error unloading entry" not in caplog.text
    assert "Unable to remove unknown service" not in caplog.text
    assert await hass.async_add_executor_job(path.read_bytes) == before
    assert await hass.config_entries.async_reload(entry.entry_id)
    assert entry.runtime_data.manager.async_get(job_id=job["id"])["name"] == "Original"
    assert not recorded


async def test_invalid_cutoffs_and_untrusted_recovery_are_preserved_without_dispatch(hass):
    store = DeferredActionsStorage(hass)
    path = Path(store._store.path)
    template = {
        **_valid_record(),
        "status": "executing",
        "sequence": [{"action": "switch.turn_off", "target": {"entity_id": ["switch.heater"]}}],
    }
    rows = []
    for value in (False, "", 0):
        rows.append({**template, "id": str(len(rows)), "valid_until": value})
    for recovery in (
        [{"action": "probe.record"}],
        [{"action": "switch.turn_off", "target": {"entity_id": ["switch.other"]}}],
        [
            {
                "action": "switch.turn_off",
                "target": {"entity_id": ["switch.heater"]},
                "data": {"unexpected": True},
            }
        ],
    ):
        rows.append(
            {
                **template,
                "id": str(len(rows)),
                "linkage": {"phase": "starting", "operation": "run_for", "recovery": recovery},
            }
        )
    await hass.async_add_executor_job(_write_store, path, rows)
    jobs, rejected = await store.async_load()
    assert not jobs and len(rejected) == len(rows)
    await store.async_save(jobs)
    assert json.loads(await hass.async_add_executor_job(path.read_bytes))["data"]["jobs"] == rows


async def test_quarantine_diagnostics_report_categories_without_record_data(hass, entry):
    store = entry.runtime_data.manager._storage
    path = Path(store._store.path)
    row = {**_valid_record(), "id": "private_id", "name": "private_name"}
    broken = {**row, "id": "private_other", "conditions": ["private_condition"]}
    assert await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_add_executor_job(_write_store, path, [row, row, broken])
    assert await hass.config_entries.async_setup(entry.entry_id)
    report = await async_get_config_entry_diagnostics(hass, entry)
    assert report["storage_healthy"]
    assert report["invalid_stored_record_count"] == 3
    assert report["invalid_stored_record_reasons"] == {"duplicate_id": 2, "invalid_condition": 1}
    assert "private_" not in json.dumps(report)


@pytest.mark.parametrize(
    "value", [2**90, {2: "numeric key", "2": "string key"}, ("tuple",), chr(0xD800)]
)
async def test_unpersistable_action_payload_rejected_before_claim_or_write(
    hass, entry, recorded, value
):

    manager = entry.runtime_data.manager
    job = await manager.async_create(
        name="Original", sequence=[{"action": "probe.record"}], delay={"hours": 1}
    )
    path = Path(manager._storage._store.path)
    before = await hass.async_add_executor_job(path.read_bytes)
    with pytest.raises(InvalidActionError):
        await manager.async_update(
            job["id"], sequence=[{"action": "probe.record", "data": {"payload": value}}]
        )
    assert await hass.async_add_executor_job(path.read_bytes) == before
    assert manager.summary()["storage_healthy"]
    assert (await manager.async_execute_now(job["id"]))["status"] == "completed"
    assert len(recorded) == 1


@pytest.mark.parametrize("value", [2**90, chr(0xD800)])
async def test_unwriteable_stored_values_preserve_original_even_in_quarantine(hass, value):
    storage = DeferredActionsStorage(hass)
    path = Path(storage._store.path)
    original = await hass.async_add_executor_job(
        _write_store, path, [_valid_record(), {"bad": value}]
    )
    with pytest.raises(ConfigEntryNotReady):
        await storage.async_load()
    with pytest.raises(RuntimeError):
        await storage.async_save({})
    assert await hass.async_add_executor_job(path.read_bytes) == original


async def test_verify_queue_contents_as_well_as_generation(hass, entry, recorded, monkeypatch):

    manager = entry.runtime_data.manager
    store = manager._storage._store
    real_save = store.async_save

    async def lose_jobs(snapshot):
        await real_save({**snapshot, "jobs": []})

    with monkeypatch.context() as change:
        change.setattr(store, "async_save", lose_jobs)
        with pytest.raises(StorageError):
            await manager.async_create(
                name="Probe", sequence=[{"action": "probe.record"}], delay={"hours": 1}
            )
    assert not manager.jobs and not recorded


async def test_invalid_unicode_in_metadata_or_action_errors_cannot_block_queue(
    hass, entry, recorded
):
    manager = entry.runtime_data.manager
    bad = chr(0xD800)
    data = {"name": "Probe", "sequence": [{"action": "probe.record"}], "delay": {"minutes": 3}}
    with pytest.raises(ValueError):
        await manager.async_create(**data, description=bad)
    job = await manager.async_create(**data)
    with pytest.raises(ValueError):
        await manager.async_update(job["id"], tags=[bad])

    async def fail(call):
        raise RuntimeError("Device error " + bad)

    hass.services.async_register("probe", "fail", fail)
    broken = await manager.async_create(**{**data, "sequence": [{"action": "probe.fail"}]})
    assert (await manager.async_execute_now(broken["id"]))["status"] == "failed"
    assert manager.summary()["storage_healthy"]
    assert (await manager.async_execute_now(job["id"]))["status"] == "completed"
    jobs, invalid = await DeferredActionsStorage(hass).async_load()
    assert not invalid and len(jobs) == 2
    assert len(recorded) == 1


async def test_recovery_markers_cannot_resume_as_arbitrary_or_unjournaled_jobs(hass):
    store = DeferredActionsStorage(hass)
    path = Path(store._store.path)
    template = {**_valid_record(), "status": "pending", "sequence": [{"action": "probe.record"}]}
    rows = [
        {**template, "id": str(i), "linkage": linkage}
        for i, linkage in enumerate(
            (
                {"operation": "run_for", "phase": "starting", "recovery": []},
                {"operation": "run_for", "phase": "recovering"},
                {"operation": "run_for", "phase": "recovering", "incomplete": "no"},
            )
        )
    ]
    rows[-1]["sequence"] = [
        {"action": "switch.turn_off", "target": {"entity_id": ["switch.heater"]}}
    ]
    await hass.async_add_executor_job(_write_store, path, rows)
    jobs, rejected = await store.async_load()
    assert not jobs and len(rejected) == len(rows)
    await store.async_save(jobs)
    assert json.loads(await hass.async_add_executor_job(path.read_bytes))["data"]["jobs"] == rows


@pytest.mark.parametrize(("intended", "stored"), [(True, 1), (False, 0), (1, 1.0)])
async def test_verify_queue_detects_type_changes_in_service_data(
    hass, entry, recorded, monkeypatch, intended, stored
):
    """Python equality alone conflates JSON numbers and booleans."""
    manager = entry.runtime_data.manager
    store = manager._storage._store
    real_save = store.async_save

    async def coerce(snapshot):
        altered = json.loads(json.dumps(snapshot))
        altered["jobs"][0]["sequence"][0]["data"]["value"] = stored
        await real_save(altered)

    with monkeypatch.context() as change:
        change.setattr(store, "async_save", coerce)
        with pytest.raises(StorageError):
            await manager.async_create(
                name="Typed value",
                sequence=[{"action": "probe.record", "data": {"value": intended}}],
                delay={"hours": 1},
            )
    assert not manager.jobs and not recorded
    assert not manager.summary()["storage_healthy"]
    await manager._async_retry_storage(datetime.now(UTC))
    assert await DeferredActionsStorage(hass).async_load() == ({}, [])

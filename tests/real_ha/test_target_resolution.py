"""Check HA helper domains and registry references against real entity services."""

import asyncio

import pytest
from homeassistant.core import callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import label_registry as lr
from homeassistant.setup import async_setup_component

from custom_components.deferred_actions.const import DOMAIN
from custom_components.deferred_actions.models import utc_now
from custom_components.deferred_actions.run_for import panel_options
from custom_components.deferred_actions.storage import DeferredActionsStorage
from custom_components.deferred_actions.targets import inspect_targets


@pytest.fixture
async def helper(hass, entry):
    assert await async_setup_component(
        hass, "input_boolean", {"input_boolean": {"review": {"initial": False}}}
    )
    await hass.async_block_till_done()
    entity_id = "input_boolean.review"
    assert hass.states.is_state(entity_id, "off")
    return er.async_get(hass).async_get(entity_id)


async def service(hass, operation, **data):
    result = await hass.services.async_call(
        DOMAIN, operation, data, blocking=True, return_response=True
    )
    return result["job"]


@pytest.fixture
async def lounge(hass, entry, helper):
    """A working HA helper alongside a second registry entry without a state."""
    area = ar.async_get(hass).async_create("Lounge")
    label = lr.async_get(hass).async_create("Evening")
    devices = dr.async_get(hass)
    device = devices.async_get_or_create(
        config_entry_id=entry.entry_id, identifiers={("probe", "spare")}
    )
    devices.async_update_device(device.id, area_id=area.id)
    registry = er.async_get(hass)
    spare = registry.async_get_or_create(
        "input_boolean",
        "probe",
        "spare",
        suggested_object_id="spare",
        device_id=device.id,
        original_name="Spare",
    )
    for entity in (helper, spare):
        registry.async_update_entity(entity.entity_id, area_id=area.id, labels={label.label_id})
    await hass.async_block_till_done()
    return {"area_id": area.id, "label_id": label.label_id}, device.id


@pytest.mark.parametrize("selector", ["area_id", "label_id", "inherited_area"])
@pytest.mark.parametrize("reason", ["user", "integration", "device"])
async def test_indirect_disabled_target_does_not_fail_working_helper(
    hass, lounge, selector, reason
):
    selectors, device_id = lounge
    registry = er.async_get(hass)
    if selector == "inherited_area":
        registry.async_update_entity("input_boolean.spare", area_id=None)
        selector = "area_id"
    if reason == "device":
        dr.async_get(hass).async_update_device(device_id, disabled_by=dr.DeviceEntryDisabler.USER)
    else:
        registry.async_update_entity(
            "input_boolean.spare", disabled_by=er.RegistryEntryDisabler(reason)
        )
    await hass.async_block_till_done()
    assert registry.async_get("input_boolean.spare").disabled_by == reason
    job = await service(
        hass,
        "create",
        name="Evening",
        delay=60,
        sequence={"action": "input_boolean.turn_on", "target": {selector: selectors[selector]}},
    )
    result = await service(hass, "execute_now", job_id=job["id"])
    assert hass.states.is_state("input_boolean.review", "on")
    assert result["status"] == "completed" and not result["terminal_reason"]


@pytest.mark.parametrize("selector", ["area_id", "label_id"])
async def test_disabled_member_neither_delays_startup_nor_hides_panel_pair(
    hass, entry, lounge, hass_ws_client, selector
):
    selectors, _ = lounge
    target = {selector: selectors[selector]}
    registry = er.async_get(hass)
    registry.async_update_entity("input_boolean.spare", disabled_by=er.RegistryEntryDisabler.USER)
    client = await hass_ws_client(hass)
    await client.send_json(
        {"id": 1, "type": f"{DOMAIN}/run_for_options", "data": {"target": target}}
    )
    (option,) = (await client.receive_json())["result"]
    await client.close()
    assert option["entities"] == ["input_boolean.review"]
    manager = entry.runtime_data.manager
    manager._cold_start = True
    job = await service(
        hass,
        "create",
        name="Startup",
        delay=60,
        sequence={"action": "input_boolean.turn_on", "target": target},
    )
    saved = manager.jobs[job["id"]]
    saved.execute_at = utc_now()
    await manager._async_due_callback(utc_now())
    assert not manager._readiness and saved.status == "completed" and not saved.terminal_reason
    assert hass.states.is_state("input_boolean.review", "on")


@pytest.mark.parametrize("kind", ["offline", "explicit", "both", "only"])
async def test_disabled_filter_never_converts_missing_device_commands_to_success(
    hass, entry, lounge, kind
):
    selectors, _ = lounge
    registry = er.async_get(hass)
    target = {"area_id": selectors["area_id"]}
    if kind == "offline":
        hass.states.async_set("input_boolean.spare", "unavailable")
    else:
        registry.async_update_entity(
            "input_boolean.spare", disabled_by=er.RegistryEntryDisabler.USER
        )
    if kind == "explicit":
        target = {"entity_id": ["input_boolean.review", "input_boolean.spare"]}
    if kind == "both":
        target["entity_id"] = "input_boolean.spare"
    if kind == "only":
        registry.async_update_entity("input_boolean.review", area_id=None)
        assert not panel_options(hass, target)
        with pytest.raises(ServiceValidationError):
            await service(
                hass, "run_for", duration=60, target=target, start_action="input_boolean.turn_on"
            )
    failures = []

    @callback
    def failed(event):
        failures.append(event.data["job_id"])

    hass.bus.async_listen(f"{DOMAIN}_job_failed", failed)
    job = await service(
        hass,
        "create",
        name="Partial",
        delay=60,
        sequence={"action": "input_boolean.turn_on", "target": target},
    )
    result = await service(hass, "execute_now", job_id=job["id"])
    await hass.async_block_till_done()
    assert result["status"] == "failed" and failures == [job["id"]]
    assert hass.states.is_state("input_boolean.review", "off" if kind == "only" else "on")
    if kind != "only":
        assert "input_boolean.spare" in result["last_error"]


async def test_combined_area_omits_disabled_and_excluded_entities(hass, entry, lounge):
    selectors, _ = lounge
    registry = er.async_get(hass)
    registry.async_update_entity("input_boolean.spare", disabled_by=er.RegistryEntryDisabler.USER)
    for name in ("lamp", "excluded"):
        entity = registry.async_get_or_create("switch", "probe", name, suggested_object_id=name)
        registry.async_update_entity(entity.entity_id, area_id=selectors["area_id"])
        hass.states.async_set(entity.entity_id, "off")

    @callback
    def switch(call):
        assert call.data["entity_id"] == ["switch.lamp"]
        hass.states.async_set("switch.lamp", call.service.removeprefix("turn_"))

    for command in ("turn_on", "turn_off"):
        hass.services.async_register("switch", command, switch)
    target = {"area_id": selectors["area_id"], "exclude": {"entity_id": "switch.excluded"}}
    option = next(pair for pair in panel_options(hass, target) if pair.get("combined"))
    assert option["entities"] == ["input_boolean.review", "switch.lamp"]
    job = await service(
        hass,
        "run_for",
        duration=60,
        target=target,
        panel_entities=option["entities"],
        start_action=option["start"],
        end_action=option["end"],
    )
    assert hass.states.is_state("switch.lamp", "on")
    assert hass.states.is_state("input_boolean.review", "on")
    registry.async_update_entity("input_boolean.spare", disabled_by=None)
    hass.states.async_set("input_boolean.spare", "on")
    new = next(pair for pair in panel_options(hass, target) if pair.get("combined"))
    assert "input_boolean.spare" in new["entities"]
    result = await service(hass, "execute_now", job_id=job["id"])
    assert result["status"] == "completed"
    assert hass.states.is_state("input_boolean.spare", "on")
    assert hass.states.is_state("input_boolean.review", "off")
    assert hass.states.is_state("switch.lamp", "off")


async def test_disabling_a_frozen_target_preserves_recovery_on_disk(hass, entry, lounge):
    selectors, _ = lounge
    registry = er.async_get(hass)
    hass.states.async_set("input_boolean.spare", "off")
    manager = entry.runtime_data.manager
    target = {"area_id": selectors["area_id"]}
    (pair,) = panel_options(hass, target)
    assert pair["entities"] == ["input_boolean.review", "input_boolean.spare"]
    end = [{"action": pair["end"], "target": {"entity_id": pair["entities"]}}]
    prepared = await manager.async_prepare_create(
        name="Interrupted", delay={"minutes": 5}, sequence=end, linkage={"operation": "run_for"}
    )
    await manager.async_record_start(prepared, end)
    hass.states.async_remove("input_boolean.spare")
    registry.async_update_entity("input_boolean.spare", disabled_by=er.RegistryEntryDisabler.USER)
    saved, invalid = await DeferredActionsStorage(hass).async_load()
    assert not invalid and saved[prepared.job.id].linkage["recovery"] == end
    assert inspect_targets(hass, end).missing == {"input_boolean.spare"}
    assert panel_options(hass, target)[0]["entities"] == ["input_boolean.review"]
    finished = asyncio.Event()

    @callback
    def failed(event):
        if event.data["job_id"] == prepared.job.id:
            finished.set()

    hass.bus.async_listen(f"{DOMAIN}_job_failed", failed)
    assert await hass.config_entries.async_reload(entry.entry_id)
    async with asyncio.timeout(5):
        await finished.wait()
    saved, invalid = await DeferredActionsStorage(hass).async_load()
    assert not invalid
    recovered = saved[prepared.job.id]
    assert recovered.sequence == end and recovered.status == "failed"
    assert "complete recovery" in recovered.last_error


async def test_legacy_entity_data_still_pairs_on_a_helper(hass, helper):
    job = await service(
        hass,
        "run_for",
        duration="00:05:00",
        start_sequence={"action": "input_boolean.turn_on", "data": {"entity_id": helper.entity_id}},
        end_sequence={"action": "input_boolean.turn_off", "data": {"entity_id": helper.entity_id}},
    )
    assert hass.states.is_state(helper.entity_id, "on")
    assert job["sequence"][0]["target"] == {"entity_id": [helper.entity_id]}
    result = await service(hass, "execute_now", job_id=job["id"])
    assert result["status"] == "completed" and hass.states.is_state(helper.entity_id, "off")


async def test_missing_helper_in_service_data_is_not_reported_as_completed(hass, helper):
    job = await service(
        hass,
        "create",
        name="Missing",
        delay="00:05:00",
        sequence={"action": "input_boolean.turn_on", "data": {"entity_id": "input_boolean.absent"}},
    )
    result = await service(hass, "execute_now", job_id=job["id"])
    assert result["status"] == "failed"
    assert "input_boolean.absent" in result["last_error"]


async def test_helper_device_without_matching_entity_is_rejected(hass, entry, helper):
    device = dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id, identifiers={("probe", "unrelated")}
    )
    with pytest.raises(ServiceValidationError, match="matching entities"):
        await service(
            hass,
            "run_for",
            duration="00:05:00",
            start_action="input_boolean.turn_on",
            target={"device_id": device.id},
        )
    assert not entry.runtime_data.manager.jobs


async def test_registered_helper_domain_is_an_entity_component(hass, entry):
    assert await async_setup_component(
        hass, "input_number", {"input_number": {"volume": {"min": 0, "max": 10}}}
    )
    job = await service(
        hass,
        "create",
        name="Missing number",
        delay="00:05:00",
        sequence={
            "action": "input_number.set_value",
            "data": {"entity_id": "input_number.absent", "value": 4},
        },
    )
    result = await service(hass, "execute_now", job_id=job["id"])
    assert result["status"] == "failed"
    assert "input_number.absent" in result["last_error"]


async def test_registered_uuid_reaches_ha_without_becoming_a_missing_target(hass, helper):
    step = {"action": "input_boolean.turn_on", "target": {"entity_id": helper.id}}
    job = await service(hass, "create", name="Registry reference", delay="00:05:00", sequence=step)
    assert job["sequence"] == [step]
    renamed = "input_boolean.renamed"
    er.async_get(hass).async_update_entity(helper.entity_id, new_entity_id=renamed)
    await hass.async_block_till_done()
    assert hass.states.is_state(renamed, "off")
    result = await service(hass, "execute_now", job_id=job["id"])
    assert result["status"] == "completed" and not result["terminal_reason"]
    assert hass.states.is_state(renamed, "on")


async def test_registered_uuid_resolves_once_for_both_run_for_halves(hass, helper):
    job = await service(
        hass,
        "run_for",
        duration="00:05:00",
        start_action="input_boolean.turn_on",
        target={"entity_id": [helper.id, helper.entity_id]},
    )
    assert hass.states.is_state(helper.entity_id, "on")
    assert job["sequence"][0]["target"] == {"entity_id": [helper.entity_id]}
    result = await service(hass, "execute_now", job_id=job["id"])
    assert result["status"] == "completed" and hass.states.is_state(helper.entity_id, "off")


async def test_dangling_uuid_never_drops_out_of_a_paired_selection(hass, entry, helper):
    with pytest.raises(ServiceValidationError):
        await service(
            hass,
            "run_for",
            duration="00:05:00",
            start_action="input_boolean.turn_on",
            target={"entity_id": [helper.entity_id, "a" * 32]},
        )
    assert hass.states.is_state(helper.entity_id, "off")
    assert not entry.runtime_data.manager.jobs


async def test_disabled_placeholder_cannot_hide_missing_only_target(hass, helper):
    job = await service(
        hass,
        "create",
        name="Only one enabled target",
        delay="00:05:00",
        sequence=[
            {"delay": "00:00:20", "enabled": "off"},
            {"action": "input_boolean.turn_on", "target": {"entity_id": "input_boolean.absent"}},
        ],
    )
    result = await service(hass, "execute_now", job_id=job["id"])
    assert result["status"] == "failed"
    assert "input_boolean.absent" in result["last_error"]


@pytest.mark.parametrize(
    "extra",
    [
        {"data": {"invalid_option": "typo"}},
        {"data_template": {"invalid_option": "typo"}},
        {"response_variable": "unavailable_response"},
    ],
)
async def test_invalid_literal_end_call_is_rejected_before_start(hass, entry, helper, extra):
    target = {"entity_id": helper.entity_id}
    with pytest.raises(ServiceValidationError):
        await service(
            hass,
            "run_for",
            duration="00:05:00",
            start_sequence={"action": "input_boolean.turn_on", "target": target},
            end_sequence={"action": "input_boolean.turn_off", "target": target, **extra},
        )
    assert hass.states.is_state(helper.entity_id, "off")
    assert not entry.runtime_data.manager.jobs


@pytest.mark.parametrize(
    ("field", "selector"),
    [
        ("data", "device_id"),
        ("data", "area_id"),
        ("data_template", "entity_id"),
        ("data_template", "label_id"),
    ],
)
async def test_literal_service_data_selectors_report_missing_targets(hass, helper, field, selector):
    job = await service(
        hass,
        "create",
        name="Empty selection",
        delay="00:05:00",
        sequence={
            "action": "input_boolean.turn_on",
            field: {selector: "input_boolean.absent" if selector == "entity_id" else "absent"},
        },
    )
    result = await service(hass, "execute_now", job_id=job["id"])
    assert result["status"] == "failed"
    assert "Unavailable targets" in result["last_error"]
    assert hass.states.is_state(helper.entity_id, "off")


async def test_merge_legacy_service_selectors_with_explicit_target(hass, helper):
    job = await service(
        hass,
        "create",
        name="Mixed selection",
        delay="00:05:00",
        sequence={
            "action": "input_boolean.turn_on",
            "data": {"area_id": "absent", "entity_id": "input_boolean.obsolete"},
            "target": {"entity_id": helper.entity_id},
        },
    )
    result = await service(hass, "execute_now", job_id=job["id"])
    assert result["status"] == "completed" and hass.states.is_state(helper.entity_id, "on")
    assert "unresolved selection" in result["terminal_reason"]
    assert "obsolete" not in result["terminal_reason"]


@pytest.mark.parametrize("paired", [False, True])
async def test_empty_optional_lists_leave_selected_area_intact(hass, helper, paired):
    area = ar.async_get(hass).async_create("Office")
    er.async_get(hass).async_update_entity(helper.entity_id, area_id=area.id)
    await hass.async_block_till_done()
    target = {"entity_id": [], "device_id": [], "area_id": [area.id]}
    if paired:
        job = await service(
            hass,
            "run_for",
            duration="00:05:00",
            start_action="input_boolean.turn_on",
            target=target,
        )
        assert hass.states.is_state(helper.entity_id, "on")
        assert job["sequence"][0]["target"] == {"entity_id": [helper.entity_id]}
    else:
        job = await service(
            hass,
            "create",
            name="Office",
            delay="00:05:00",
            sequence={"action": "input_boolean.turn_on", "target": target},
        )
    result = await service(hass, "execute_now", job_id=job["id"])
    assert result["status"] == "completed" and not result["terminal_reason"]
    assert hass.states.is_state(helper.entity_id, "off" if paired else "on")


async def test_empty_explicit_lists_cannot_report_success_or_start_a_pair(hass, helper):
    target = {"entity_id": [], "device_id": []}
    with pytest.raises(ServiceValidationError, match="Choose a target"):
        await service(
            hass,
            "create",
            name="No selection",
            delay="00:05:00",
            sequence={"action": "input_boolean.turn_on", "target": target},
        )
    with pytest.raises(ServiceValidationError):
        await service(
            hass,
            "run_for",
            duration="00:05:00",
            start_action="input_boolean.turn_on",
            target=target,
        )
    assert hass.states.is_state(helper.entity_id, "off")


@pytest.mark.parametrize("paired", [False, True])
async def test_named_script_receives_entity_id_as_a_variable(hass, entry, recorded, paired):
    assert await async_setup_component(
        hass,
        "script",
        {
            "script": {
                "report_missing": {
                    "sequence": [
                        {"action": "probe.record", "data": {"reference": "{{ entity_id }}"}}
                    ]
                }
            }
        },
    )
    step = {"action": "script.report_missing", "data": {"entity_id": "switch.archived"}}
    if paired:
        await service(
            hass,
            "run_for",
            duration="00:05:00",
            start_sequence=step,
            end_sequence={"action": "probe.record"},
        )
    else:
        job = await service(hass, "create", name="Offline report", delay="00:05:00", sequence=step)
        result = await service(hass, "execute_now", job_id=job["id"])
        assert result["status"] == "completed" and not result["terminal_reason"]
    assert len(recorded) == 1 and recorded[0].data["reference"] == "switch.archived"


async def test_device_service_can_keep_an_entity_id_payload(hass, entry, recorded):
    device = dr.async_get(hass).async_get_or_create(
        config_entry_id=entry.entry_id, identifiers={("probe", "bridge")}
    )
    step = {
        "action": "probe.record",
        "target": {"device_id": device.id},
        "data": {"entity_id": "switch.archived"},
    }
    job = await service(
        hass, "run_for", duration="00:05:00", start_sequence=step, end_sequence=step
    )
    await service(hass, "execute_now", job_id=job["id"])
    assert len(recorded) == 2
    for call in recorded:
        assert call.data["entity_id"] == "switch.archived"
        assert call.data["device_id"] == [device.id]


@pytest.mark.parametrize("selection", ["wrong", "mixed", "group"])
async def test_helper_targets_distinguish_domain_mismatches_from_groups(
    hass, helper, recorded, selection
):
    target = {
        "wrong": "switch.probe",
        "mixed": ["switch.probe", helper.entity_id],
        "group": "group.helpers",
    }[selection]
    hass.states.async_set("group.helpers", "off", {"entity_id": [helper.entity_id]})
    job = await service(
        hass,
        "create",
        name=selection,
        delay="00:05:00",
        sequence={"action": "input_boolean.turn_on", "target": {"entity_id": target}},
    )
    result = await service(hass, "execute_now", job_id=job["id"])
    if selection == "wrong":
        assert result["status"] == "failed"
        assert "switch.probe" in result["last_error"]
        assert hass.states.is_state(helper.entity_id, "off")
    else:
        assert result["status"] == "completed" and hass.states.is_state(helper.entity_id, "on")
        if selection == "mixed":
            assert "switch.probe" in result["terminal_reason"]
        else:
            assert not result["terminal_reason"]


@pytest.mark.parametrize("half", ["start_sequence", "end_sequence"])
async def test_shared_yaml_service_data_stays_intact_per_step(hass, helper, recorded, half):
    # YAML anchors can give several steps the very same mapping.
    shared = {"entity_id": helper.entity_id}
    on = {"action": "input_boolean.turn_on", "data": shared}
    off = {"action": "input_boolean.turn_off", "data": shared}
    data = {"start_sequence": [on], "end_sequence": [off]}
    selected = data[half]
    selected.extend([{"action": "probe.record", "data": shared}, dict(selected[0])])
    job = await service(hass, "run_for", duration="00:05:00", **data)
    assert hass.states.is_state(helper.entity_id, "on")
    result = await service(hass, "execute_now", job_id=job["id"])
    assert result["status"] == "completed" and hass.states.is_state(helper.entity_id, "off")
    assert len(recorded) == 1 and recorded[0].data["entity_id"] == helper.entity_id
    assert shared == {"entity_id": helper.entity_id}


@pytest.mark.parametrize("mixed", [False, True])
async def test_missing_paired_end_entity_stops_a_real_turn_on(hass, entry, helper, mixed):
    selected = ["input_boolean.typo"]
    if mixed:
        selected.append(helper.entity_id)
    with pytest.raises(ServiceValidationError, match=r"input_boolean\.typo"):
        await service(
            hass,
            "run_for",
            duration="00:05:00",
            start_sequence={
                "action": "input_boolean.turn_on",
                "target": {"entity_id": helper.entity_id},
            },
            end_sequence={"action": "input_boolean.turn_off", "target": {"entity_id": selected}},
        )
    assert hass.states.is_state(helper.entity_id, "off")
    assert not entry.runtime_data.manager.jobs and not entry.runtime_data.manager._start_intents


async def test_recheck_paired_end_entity_after_saving(hass, entry, helper, monkeypatch):
    manager = entry.runtime_data.manager
    other = "input_boolean.other"
    hass.states.async_set(other, "off")
    save = manager._storage.async_save

    async def remove_during_write(jobs):
        await save(jobs)
        if manager._start_intents:
            hass.states.async_remove(other)

    monkeypatch.setattr(manager._storage, "async_save", remove_during_write)
    with pytest.raises(ServiceValidationError, match=other):
        await service(
            hass,
            "run_for",
            duration="00:05:00",
            start_sequence={
                "action": "input_boolean.turn_on",
                "target": {"entity_id": helper.entity_id},
            },
            end_sequence={"action": "input_boolean.turn_off", "target": {"entity_id": other}},
        )
    assert hass.states.is_state(helper.entity_id, "off")
    assert not manager.jobs and not manager._start_intents


async def test_registered_end_entity_can_load_later(hass, entry, helper):
    # A registered entity can have no state yet. A spelling mistake cannot.
    registry = er.async_get(hass)
    known = registry.async_get_or_create(
        "input_boolean", "probe", "planned", suggested_object_id="planned"
    )
    assert hass.states.get(known.entity_id) is None
    job = await service(
        hass,
        "run_for",
        duration="00:05:00",
        start_sequence={
            "action": "input_boolean.turn_on",
            "target": {"entity_id": helper.entity_id},
        },
        end_sequence={
            "action": "input_boolean.turn_off",
            "target": {"entity_id": [helper.entity_id, known.entity_id]},
        },
    )
    assert job["status"] == "pending" and hass.states.is_state(helper.entity_id, "on")
    assert known.entity_id in job["sequence"][0]["target"]["entity_id"]


@pytest.mark.parametrize("top_valid", [False, True])
async def test_legacy_entity_id_overrides_explicit_entity_like_ha(hass, helper, top_valid):
    valid, missing = helper.entity_id, "input_boolean.unknown"
    step = {
        "action": "input_boolean.turn_on",
        "entity_id": valid if top_valid else missing,
        "target": {"entity_id": missing if top_valid else valid},
    }
    job = await service(hass, "create", name="Overlapping targets", delay="00:05:00", sequence=step)
    result = await service(hass, "execute_now", job_id=job["id"])
    if top_valid:
        assert result["status"] == "completed" and not result["terminal_reason"]
        assert hass.states.is_state(valid, "on")
    else:
        assert result["status"] == "failed" and missing in result["last_error"]
        assert hass.states.is_state(valid, "off")


@pytest.mark.parametrize("kind", ["data", "data_template", "key"])
async def test_dynamic_data_can_add_a_target_beside_a_missing_area(hass, helper, kind):
    step = {
        "action": "input_boolean.turn_on",
        "target": {"area_id": "not_configured"},
    }
    if kind == "key":
        step["data"] = {"{{ 'entity_id' }}": helper.entity_id}
    else:
        step[kind] = "{{ dict(entity_id='input_boolean.review') }}"
    job = await service(hass, "create", name="Dynamic selection", delay="00:05:00", sequence=step)
    result = await service(hass, "execute_now", job_id=job["id"])
    assert result["status"] == "completed" and hass.states.is_state(helper.entity_id, "on")


async def test_templated_non_selector_value_still_checks_static_targets(hass, entry):
    assert await async_setup_component(
        hass, "input_number", {"input_number": {"volume": {"min": 0, "max": 10}}}
    )
    step = {
        "action": "input_number.set_value",
        "data": {"value": "{{ 3 + 4 }}"},
        "target": {"entity_id": "input_number.absent"},
    }
    job = await service(hass, "create", name="Static selection", delay="00:05:00", sequence=step)
    result = await service(hass, "execute_now", job_id=job["id"])
    assert result["status"] == "failed" and "input_number.absent" in result["last_error"]


@pytest.mark.parametrize(
    "step",
    [
        {"action": "switch.turn_off"},
        {"action": "homeassistant.turn_off"},
        {"action": "homeassistant.turn_on", "data": {"entity_id": [" "]}},
        {"action": "homeassistant.toggle", "target": {}},
        {"service": "input_boolean.turn_on", "target": {}},
        {"action": "input_boolean.turn_on", "target": {"entity_id": []}},
        {"action": "input_boolean.turn_on", "target": {"entity_id": "none"}},
        {"action": "input_boolean.turn_on", "data": {"entity_id": []}},
        {"repeat": {"count": 1, "sequence": [{"action": "input_boolean.turn_on"}]}},
    ],
)
async def test_missing_target_rejected_on_create_and_edit(hass, entry, helper, step):
    with pytest.raises(ServiceValidationError, match="Choose a target"):
        await service(hass, "create", name="Empty", delay="00:05:00", sequence=step)
    assert not entry.runtime_data.manager.jobs
    job = await service(hass, "create", name="Valid", delay="00:05:00", sequence={"event": "ok"})
    with pytest.raises(ServiceValidationError, match="Choose a target"):
        await service(hass, "update", job_id=job["id"], sequence=step)
    assert entry.runtime_data.manager.jobs[job["id"]].sequence == [{"event": "ok"}]


async def test_generic_actions_still_accept_other_domains_and_fail_empty_legacy_calls(
    hass, entry, helper
):
    assert await async_setup_component(hass, "homeassistant", {})
    job = await service(
        hass,
        "create",
        name="Generic",
        delay=60,
        sequence={"action": "homeassistant.turn_on", "target": {"entity_id": helper.entity_id}},
    )
    assert (await service(hass, "execute_now", job_id=job["id"]))["status"] == "completed"
    assert hass.states.is_state(helper.entity_id, "on")
    legacy = await service(hass, "create", name="Legacy", delay=60, sequence={"event": "test"})
    entry.runtime_data.manager.jobs[legacy["id"]].sequence = [{"action": "homeassistant.turn_off"}]
    outcome = await service(hass, "execute_now", job_id=legacy["id"])
    assert outcome["status"] == "failed"
    assert "Choose a target for homeassistant.turn_off" in outcome["last_error"]


async def test_target_validation_respects_registered_schema_templates_and_payloads(
    hass, entry, helper, recorded
):
    from homeassistant.helpers import config_validation as cv

    hass.services.async_register("probe", "apply", lambda call: None, cv.BASE_ENTITY_SCHEMA)
    with pytest.raises(ServiceValidationError, match=r"Choose a target for probe\.apply"):
        await service(
            hass, "create", name="Schema", delay="00:05:00", sequence={"action": "probe.apply"}
        )
    steps = [
        {"action": "switch.turn_off", "enabled": False},
        {"action": "probe.record", "data": {"nested": {"action": "switch.turn_off"}}},
        {"action": "input_boolean.turn_on", "data": {"entity_id": "{{ 'input_boolean.review' }}"}},
        {"action": "input_boolean.turn_off", "target": {"entity_id": helper.entity_id}},
    ]
    job = await service(hass, "create", name="Dynamic", delay="00:05:00", sequence=steps)
    assert (await service(hass, "execute_now", job_id=job["id"]))["status"] == "completed"
    assert len(recorded) == 1


@pytest.mark.parametrize("kind", ["area", "missing_area", "all"])
async def test_match_none_does_not_hide_other_target_selectors(hass, helper, kind):
    area = ar.async_get(hass).async_create("Office")
    er.async_get(hass).async_update_entity(helper.entity_id, area_id=area.id)
    target = {"entity_id": "all" if kind == "all" else "none"}
    if kind in {"area", "missing_area"}:
        target["area_id"] = area.id if kind == "area" else "absent"
    job = await service(
        hass,
        "create",
        name="Target sentinel",
        delay="00:05:00",
        sequence={"action": "input_boolean.turn_on", "target": target},
    )
    result = await service(hass, "execute_now", job_id=job["id"])
    if kind in {"area", "all"}:
        assert result["status"] == "completed" and not result["terminal_reason"]
        assert hass.states.is_state(helper.entity_id, "on")
    else:
        assert result["status"] == "failed" and "Unavailable targets" in result["last_error"]
        assert hass.states.is_state(helper.entity_id, "off")

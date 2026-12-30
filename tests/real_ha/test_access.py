"""Check identity propagation across authenticated entry points and delayed runs."""

import pytest
from homeassistant.auth.const import GROUP_ID_READ_ONLY, GROUP_ID_USER
from homeassistant.core import Context
from homeassistant.exceptions import Unauthorized
from homeassistant.helpers import issue_registry as ir
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import MockUser

from custom_components.deferred_actions.access import async_check_execution
from custom_components.deferred_actions.const import DOMAIN
from custom_components.deferred_actions.models import ConflictError, UnsafeActionError
from custom_components.deferred_actions.services import SERVICE_NAMES, async_dispatch

CREATE = {"name": "Probe", "delay": {"minutes": 10}, "sequence": [{"action": "probe.record"}]}
SAFE = {
    "name": "Switch",
    "action": "switch.turn_off",
    "target_entities": ["switch.probe"],
    "delay": {"minutes": 5},
}


async def test_user_boundaries_and_disallowed_spoofing(
    hass, entry, hass_read_only_user, hass_ws_client, hass_read_only_access_token
):
    manager = entry.runtime_data.manager
    ctx = Context(user_id=hass_read_only_user.id)
    for operation in SERVICE_NAMES:
        with pytest.raises(Unauthorized):
            await async_dispatch(
                manager, operation, dict(SAFE) if operation == "create_safe" else {}, ctx
            )
    with pytest.raises(Unauthorized):
        await async_dispatch(manager, "list", {}, Context(user_id="removed"))
    client = await hass_ws_client(hass, hass_read_only_access_token)
    for index, name in enumerate(("list", "subscribe", "create", "run_for_options"), 1):
        await client.send_json({"id": index, "type": f"{DOMAIN}/{name}"})
        result = await client.receive_json()
        assert not result["success"] and result["error"]["code"] == "unauthorized"
    await client.close()
    assert not manager.jobs
    admin = await hass_ws_client(hass)
    await admin.send_json(
        {
            "id": 1,
            "type": f"{DOMAIN}/create",
            "data": {**CREATE, "attribution": {"created_by_user_id": None}},
        }
    )
    assert not (await admin.receive_json())["success"]
    await admin.close()
    assert not manager.jobs


async def test_creator_editor_and_requester(
    hass, entry, recorded, hass_admin_user, hass_owner_user
):
    manager = entry.runtime_data.manager
    creator = Context(user_id=hass_admin_user.id)
    admin = Context(user_id=hass_owner_user.id)
    job = (await async_dispatch(manager, "create", dict(CREATE), creator, panel=True))["job"]
    assert job["attribution"]["created_by_user_id"] == creator.user_id
    target = {"job_id": job["id"]}
    changed = (await async_dispatch(manager, "update", {**target, "name": "Renamed"}, admin))["job"]
    assert changed["attribution"]["last_edited_by_user_id"] == admin.user_id
    copy = (await async_dispatch(manager, "duplicate", {**target, "delay": {"hours": 1}}, admin))[
        "job"
    ]
    assert copy["attribution"]["created_by_user_id"] == admin.user_id
    assert copy["linkage"]["original_creator"] == creator.user_id
    completed = (await async_dispatch(manager, "execute_now", target, admin))["job"]
    assert completed["attribution"]["run_requested_by_user_id"] == admin.user_id
    assert recorded[0].context.user_id == creator.user_id
    assert recorded[0].context.parent_id == creator.id


async def test_user_running_a_script_keeps_their_own_permissions(hass, entry, recorded):
    user = MockUser(groups=[await hass.auth.async_get_group(GROUP_ID_USER)]).add_to_hass(hass)
    manager = entry.runtime_data.manager
    existing = await manager.async_create(**CREATE, job_key="protected")
    requests = {
        "create": CREATE,
        "run_for": {"duration": 120, "start_action": "switch.turn_on", "entity_id": "switch.probe"},
        "extend": {"job_key": "protected", "duration": 120},
        "create_safe": SAFE,
    }
    scripts = {
        f"try_{action}": {"sequence": [{"action": f"{DOMAIN}.{action}", "data": data}]}
        for action, data in requests.items()
    }
    assert await async_setup_component(hass, "script", {"script": scripts})
    for action in ("create", "run_for", "extend"):
        with pytest.raises(Unauthorized):
            await hass.services.async_call(
                "script", f"try_{action}", {}, context=Context(user_id=user.id), blocking=True
            )
    assert list(manager.jobs) == [existing["id"]]
    assert manager.jobs[existing["id"]].revision == existing["revision"]
    await hass.services.async_call(
        "script", "try_create_safe", {}, context=Context(user_id=user.id), blocking=True
    )
    safe = manager.async_get(name=SAFE["name"])
    assert safe["attribution"]["restricted"]
    assert safe["attribution"]["created_by_user_id"] == user.id


async def test_restricted_creation_and_revocation(hass, entry, recorded):
    manager = entry.runtime_data.manager
    user = MockUser(groups=[await hass.auth.async_get_group(GROUP_ID_USER)]).add_to_hass(hass)
    ctx = Context(user_id=user.id)
    protected = (
        await async_dispatch(manager, "create", {**CREATE, "job_key": "shared"}, Context())
    )["job"]
    manager.update_options({"default_conflict_mode": "replace_same_key"})
    for mode in ("cancel_same_key", "replace_same_key"):
        with pytest.raises(UnsafeActionError):
            await async_dispatch(
                manager, "create_safe", {**SAFE, "job_key": "shared", "conflict_mode": mode}, ctx
            )
    with pytest.raises(ConflictError):
        await async_dispatch(manager, "create_safe", {**SAFE, "job_key": "shared"}, ctx)
    assert manager.jobs[protected["id"]].revision == 1
    safe = (await async_dispatch(manager, "create_safe", dict(SAFE), ctx))["job"]
    assert safe["attribution"]["restricted"]
    user.is_active = False
    assert (await manager.async_execute_now(safe["id"]))["status"] == "failed"
    assert not recorded


async def test_demoted_user_cannot_run_delayed_script(hass, entry, recorded, hass_read_only_user):
    manager = entry.runtime_data.manager
    job = await manager.async_create(
        **CREATE, attribution={"created_by_user_id": hass_read_only_user.id}
    )
    result = await manager.async_execute_now(job["id"])
    assert result["status"] == "failed" and "Unauthorized" in result["last_error"]
    assert not recorded


async def test_legacy_review_and_adoption(hass, entry, hass_admin_user):
    manager = entry.runtime_data.manager
    legacy = await manager.async_create(**CREATE, source="frontend")
    assert await hass.config_entries.async_reload(entry.entry_id)
    manager = entry.runtime_data.manager
    assert ir.async_get(hass).async_get_issue(DOMAIN, "review_legacy")
    assert manager.jobs[legacy["id"]].status == "pending"
    ctx = Context(user_id=hass_admin_user.id)
    reviewed = await manager.async_update(legacy["id"], name="Reviewed", actor=ctx)
    assert not reviewed["needs_review"]
    assert reviewed["attribution"]["execution_user_id"] == ctx.user_id
    assert not ir.async_get(hass).async_get_issue(DOMAIN, "review_legacy")


async def test_registered_restricted_action_round_trip(hass, entry, recorded):
    """Use the actual service registry and check the caller on the delayed effect."""
    user = MockUser(groups=[await hass.auth.async_get_group(GROUP_ID_USER)]).add_to_hass(hass)
    context = Context(user_id=user.id)

    async def turn_off(call):
        recorded.append(call)

    hass.services.async_register("switch", "turn_off", turn_off)
    result = await hass.services.async_call(
        DOMAIN,
        "create_safe",
        {**SAFE, "conditions": {"condition": "state", "entity_id": "switch.probe", "state": "on"}},
        blocking=True,
        return_response=True,
        context=context,
    )
    assert result["job"]["attribution"]["restricted"] is True
    assert await hass.config_entries.async_reload(entry.entry_id)
    manager = entry.runtime_data.manager
    job_id = result["job"]["id"]
    outcome = await manager.async_execute_now(job_id)
    assert outcome["status"] == "completed" and len(recorded) == 1
    assert recorded[0].context.user_id == user.id
    assert recorded[0].context.parent_id == context.id


@pytest.mark.parametrize(
    "data", [{"transition": "{# comment #}1"}, {"rgb_color": {"{{ name }}": 1}}]
)
async def test_safe_data_always_literal(entry, data):
    with pytest.raises(UnsafeActionError, match="templates"):
        await entry.runtime_data.manager.async_create_safe(**SAFE, data=data)


@pytest.mark.parametrize("change", ["length", "target", "data", "condition", "options"])
async def test_revalidate_restricted_config_before_use(hass, entry, recorded, change):
    """A stored restricted job must still obey the current contract on dispatch."""
    user = MockUser(groups=[await hass.auth.async_get_group(GROUP_ID_USER)]).add_to_hass(hass)
    manager = entry.runtime_data.manager
    result = await async_dispatch(manager, "create_safe", dict(SAFE), Context(user_id=user.id))
    job = manager.jobs[result["job"]["id"]]
    await async_check_execution(hass, job, manager.options)
    if change == "length":
        job.sequence *= 2
    elif change == "target":
        job.sequence[0]["target"]["area_id"] = "unused"
    elif change == "data":
        job.sequence[0]["data"]["transition"] = "{{ 1 }}"
    elif change == "condition":
        job.conditions = [{"condition": "time", "after": "01:00:00"}]
    else:
        manager.update_options({"safe_blocked_actions": ["switch.turn_off"]})
    with pytest.raises(UnsafeActionError):
        await async_check_execution(hass, job, manager.options)
    assert not recorded


async def test_non_admin_cannot_edit_or_run_admin_panel_job(
    hass, entry, recorded, hass_ws_client, hass_read_only_user, hass_read_only_access_token
):
    admin = await hass_ws_client(hass)
    await admin.send_json({"id": 1, "type": f"{DOMAIN}/create", "data": CREATE})
    created = (await admin.receive_json())["result"]["job"]
    await admin.close()
    reader = await hass_ws_client(hass, hass_read_only_access_token)
    for index, (operation, extra) in enumerate(
        (("update", {"name": "Changed"}), ("execute_now", {})), 1
    ):
        data = {"job_id": created["id"], **extra}
        with pytest.raises(Unauthorized):
            await hass.services.async_call(
                DOMAIN,
                operation,
                data,
                context=Context(user_id=hass_read_only_user.id),
                blocking=True,
            )
        await reader.send_json({"id": index, "type": f"{DOMAIN}/{operation}", "data": data})
        result = await reader.receive_json()
        assert not result["success"] and result["error"]["code"] == "unauthorized"
    await reader.close()
    original = entry.runtime_data.manager.jobs[created["id"]]
    assert original.revision == created["revision"] and original.status == "pending"
    assert not recorded


async def test_active_user_losing_control_after_create_cannot_run(hass, entry, recorded):
    user = MockUser(groups=[await hass.auth.async_get_group(GROUP_ID_USER)]).add_to_hass(hass)
    manager = entry.runtime_data.manager
    result = await async_dispatch(manager, "create_safe", dict(SAFE), Context(user_id=user.id))
    await hass.auth.async_update_user(user, group_ids=[GROUP_ID_READ_ONLY])
    assert user.is_active
    outcome = await manager.async_execute_now(result["job"]["id"])
    assert outcome["status"] == "failed"
    assert "Unauthorized" in outcome["last_error"]
    assert not recorded


@pytest.mark.parametrize("role", ["admin", "restricted"])
async def test_policy_change_while_compiling_must_prevent_dispatch(
    hass, entry, recorded, hass_admin_user, role, monkeypatch
):
    """Use real HA validation, then simulate a change before Script starts."""
    from custom_components.deferred_actions import executor

    manager = entry.runtime_data.manager
    if role == "admin":
        user = hass_admin_user
        operation, data = "create", dict(CREATE)
    else:
        user = MockUser(groups=[await hass.auth.async_get_group(GROUP_ID_USER)]).add_to_hass(hass)
        operation, data = "create_safe", dict(SAFE)

        async def turn_off(call):
            recorded.append(call)

        hass.services.async_register("switch", "turn_off", turn_off)
    result = await async_dispatch(manager, operation, data, Context(user_id=user.id))
    compile_actions = executor.async_compile_sequence

    async def delayed_validation(*args):
        runtime = await compile_actions(*args)
        if role == "admin":
            await hass.auth.async_update_user(user, group_ids=[GROUP_ID_USER])
        else:
            manager.update_options({"safe_blocked_actions": ["switch.turn_off"]})
        return runtime

    monkeypatch.setattr(executor, "async_compile_sequence", delayed_validation)
    outcome = await manager.async_execute_now(result["job"]["id"])
    assert not recorded
    assert outcome["status"] == "failed"
    assert ("Unauthorized" if role == "admin" else "blocked") in outcome["last_error"]


async def test_revocation_during_start_journal_prevents_run_for(
    hass, entry, hass_admin_user, recorded, monkeypatch
):
    manager = entry.runtime_data.manager
    journal = manager.async_record_start

    async def delayed_journal(*args, **kwargs):
        await journal(*args, **kwargs)
        await hass.auth.async_update_user(hass_admin_user, group_ids=[GROUP_ID_USER])

    monkeypatch.setattr(manager, "async_record_start", delayed_journal)
    with pytest.raises(Unauthorized):
        await hass.services.async_call(
            DOMAIN,
            "run_for",
            {
                "duration": "00:20:00",
                "start_sequence": {"action": "probe.record"},
                "end_sequence": {"action": "probe.record"},
            },
            blocking=True,
            context=Context(user_id=hass_admin_user.id),
        )
    assert not recorded and not manager.jobs and not manager._start_intents


@pytest.mark.parametrize("role", ["admin", "restricted"])
async def test_authority_is_rechecked_before_evaluating_a_prepared_condition(
    hass, entry, recorded, hass_admin_user, role, monkeypatch
):
    from homeassistant.helpers import condition

    manager = entry.runtime_data.manager
    if role == "admin":
        user = hass_admin_user
        operation, data = "create", dict(CREATE)
    else:
        user = MockUser(groups=[await hass.auth.async_get_group(GROUP_ID_USER)]).add_to_hass(hass)
        operation, data = "create_safe", dict(SAFE)
    data["conditions"] = [{"condition": "state", "entity_id": "switch.probe", "state": "off"}]
    result = await async_dispatch(manager, operation, data, Context(user_id=user.id))
    prepare = condition.async_conditions_from_config
    evaluations = []

    async def delayed(*args, **kwargs):
        checker = await prepare(*args, **kwargs)
        await hass.auth.async_update_user(user, group_ids=[GROUP_ID_READ_ONLY])

        def evaluate(variables):
            evaluations.append(True)
            return checker(variables)

        if unload := getattr(checker, "async_unload", None):
            evaluate.async_unload = unload
        return evaluate

    monkeypatch.setattr(condition, "async_conditions_from_config", delayed)
    outcome = await manager.async_execute_now(result["job"]["id"])
    assert not evaluations and not recorded
    assert outcome["status"] == "failed" and "Unauthorized" in outcome["last_error"]

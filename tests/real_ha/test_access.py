"""Check identity propagation across authenticated entry points and delayed runs."""

import pytest
from homeassistant.auth.const import GROUP_ID_USER
from homeassistant.core import Context
from homeassistant.exceptions import Unauthorized
from homeassistant.helpers import issue_registry as ir
from pytest_homeassistant_custom_component.common import MockUser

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
    for index, name in enumerate(("list", "subscribe", "create"), 1):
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

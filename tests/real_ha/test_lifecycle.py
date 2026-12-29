"""Public interface tests with no manager, service, script or storage doubles."""

import json
from pathlib import Path

from custom_components.deferred_actions.const import DOMAIN, STORAGE_KEY
from custom_components.deferred_actions.services import SERVICE_NAMES


async def test_real_panel_and_reload(hass, entry, recorded, hass_ws_client):
    assert all(hass.services.has_service(DOMAIN, name) for name in SERVICE_NAMES)
    client = await hass_ws_client(hass)
    await client.send_json({"id": 1, "type": f"{DOMAIN}/subscribe"})
    assert (await client.receive_json())["success"]
    await client.send_json(
        {
            "id": 2,
            "type": f"{DOMAIN}/create",
            "data": {
                "name": "First",
                "delay": {"minutes": 5},
                "sequence": [{"action": "probe.record"}],
            },
        }
    )
    events = [await client.receive_json() for _ in range(3)]
    result = next(msg for msg in events if msg["id"] == 2)
    assert result["success"], result
    job_id = result["result"]["job"]["id"]
    assert any(msg.get("event", {}).get("event") == "job_created" for msg in events)
    path = Path(hass.config.path(".storage", STORAGE_KEY))
    stored = json.loads(await hass.async_add_executor_job(path.read_text))
    assert stored["data"]["jobs"][0]["id"] == job_id
    await client.close()
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.runtime_data.manager.async_get(job_id=job_id)["name"] == "First"
    assert not recorded
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert all(not hass.services.has_service(DOMAIN, name) for name in SERVICE_NAMES)


async def test_consistent_snapshot_paging_and_disconnected_listener(
    hass, entry, recorded, hass_ws_client
):
    manager = entry.runtime_data.manager
    good = []

    def lost_connection(event):
        raise ConnectionError

    manager.async_subscribe(lost_connection)
    manager.async_subscribe(good.append)
    for index in range(3):
        await hass.services.async_call(
            DOMAIN,
            "create",
            {
                "name": f"Page {index}",
                "sequence": {"action": "probe.record"},
                "delay": {"minutes": index + 10},
            },
            blocking=True,
        )
    assert sum(e["event"] == "job_created" for e in good) == 3
    client = await hass_ws_client(hass)

    async def page(index, offset):
        await client.send_json(
            {"id": index, "type": f"{DOMAIN}/list", "data": {"limit": 2, "offset": offset}}
        )
        return await client.receive_json()

    first = (await page(1, 0))["result"]
    last = (await page(2, 2))["result"]
    assert first["snapshot_id"] == last["snapshot_id"]
    assert first["more"] and not last["more"]
    assert len({job["id"] for job in first["jobs"] + last["jobs"]}) == 3
    await manager.async_cancel(first["jobs"][0]["id"])
    assert (await page(3, 0))["result"]["snapshot_id"] != first["snapshot_id"]
    assert not (await page(4, -1))["success"]


async def test_connected_admin_sees_new_manager_after_entry_reload(
    hass, entry, recorded, hass_ws_client
):
    """The browser may stay connected across a reload or an options change."""
    client = await hass_ws_client(hass)
    await client.send_json({"id": 1, "type": f"{DOMAIN}/subscribe"})
    assert (await client.receive_json())["success"]
    original = entry.runtime_data.manager
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    assert not original.available
    assert (await client.receive_json())["event"] == {"event": "queue_reloaded"}
    await hass.services.async_call(
        DOMAIN,
        "create",
        {"name": "Fresh", "sequence": {"action": "probe.record"}, "delay": "00:20:00"},
        blocking=True,
    )
    created = (await client.receive_json())["event"]
    assert created["event"] == "job_created"
    assert created["job"]["name"] == "Fresh"
    assert (await client.receive_json())["event"]["event"] == "queue_summary"
    await client.send_json({"id": 2, "type": "unsubscribe_events", "subscription": 1})
    assert (await client.receive_json())["success"]
    await entry.runtime_data.manager.async_cancel(created["job"]["id"])
    await client.send_json({"id": 3, "type": f"{DOMAIN}/list"})
    assert (await client.receive_json())["id"] == 3
    await client.close()

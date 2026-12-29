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

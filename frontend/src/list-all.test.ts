import { describe, expect, it, vi } from "vitest";
import { listJobs } from "./api";
import type { HomeAssistant } from "./types";

describe("listJobs", () => {
  it("reads the first page", async () => {
    const response = { count: 0, jobs: [], more: false };
    const callWS = vi.fn().mockResolvedValue(response);
    const hass = { callWS } as unknown as HomeAssistant;

    expect(await listJobs(hass)).toBe(response);
    expect(callWS).toHaveBeenCalledWith({ type: "deferred_actions/list", data: { limit: 200, offset: 0 } });
  });
});


it("combines all pages of one consistent snapshot", async () => {
  const page = { count: 2, snapshot_id: "one", jobs: [{id:"1"}], more: true };
  const callWS = vi.fn().mockResolvedValueOnce(page).mockResolvedValueOnce({ ...page, jobs:[{id:"2"}], more:false });
  const result = await listJobs({callWS} as unknown as HomeAssistant);
  expect(result.jobs.map(job => job.id)).toEqual(["1","2"]);
  expect(callWS.mock.calls[1]?.[0].data.offset).toBe(1);
});

it("takes a single complete snapshot if the queue changes between pages", async () => {
  const first = { count: 2, snapshot_id: "one", jobs: [{id:"1"}], more: true };
  const fresh = { count: 1, snapshot_id: "two", jobs: [{id:"3"}], more: false };
  const callWS = vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(fresh).mockResolvedValueOnce(fresh);
  expect(await listJobs({callWS} as unknown as HomeAssistant)).toBe(fresh);
  expect(callWS).toHaveBeenLastCalledWith({type: "deferred_actions/list", data: {limit:null}});
});

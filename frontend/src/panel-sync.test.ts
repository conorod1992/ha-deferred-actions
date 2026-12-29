import { beforeAll, describe, expect, it, vi } from "vitest";
import type { DeferredJob, PushEvent, QueueSummary } from "./types";

let DeferredActionsPanel: typeof import("./deferred-actions-panel").DeferredActionsPanel;

beforeAll(async () => {
  Object.assign(globalThis, {
    HTMLElement: class {},
    customElements: { define: () => undefined },
  });
  ({ DeferredActionsPanel } = await import("./deferred-actions-panel"));
});

describe("panel synchronization", () => {
  it("keeps an authoritative queue summary instead of recalculating over it", () => {
    const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
    const summary: QueueSummary = { pending: 12, paused: 3, failed: 2, next_job_name: "Server next" };

    (panel.handlePush as (event: PushEvent) => void)({ event: "queue_summary", summary });

    expect(panel.summary).toBe(summary);
  });

  it.each(["history_cleaned", "queue_reloaded"])("refreshes the queue after %s", (event) => {
    const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
    const refresh = vi.fn().mockResolvedValue(undefined);
    panel.refresh = refresh;

    (panel.handlePush as (event: PushEvent) => void)({ event });

    expect(refresh).toHaveBeenCalledOnce();
  });

  it("buffers job events while a full refresh is in flight", () => {
    const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
    const job = { id: "job-1", status: "pending" } as DeferredJob;
    panel.jobs = [job];
    panel.refreshing = true;

    (panel.handlePush as (event: PushEvent) => void)({ event: "job_deleted", job_id: "job-1" });

    expect(panel.jobs).toEqual([job]);
    expect(panel.bufferedPush).toEqual([{ event: "job_deleted", job_id: "job-1" }]);
  });
});

it("discards late snapshots after the HA connection changes and releases each subscription once", async () => {
  const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
  Object.defineProperty(panel, "isConnected", { value: true });
  let release!: (v: unknown) => void;
  const pending = new Promise((resolve) => {
    release = resolve;
  });
  const firstUnsubscribe = vi.fn();
  const secondUnsubscribe = vi.fn();
  const firstConnection = {
    subscribeMessage: vi.fn(async () => firstUnsubscribe),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  const secondConnection = {
    subscribeMessage: vi.fn(async () => secondUnsubscribe),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  const list = (name: string) => ({
    jobs: [{ id: name, status: "pending", name, execute_at: "2026-01-01T10:00:00Z" }],
    count: 1,
    more: false,
  });
  panel.hass = { connection: firstConnection, callWS: () => pending };
  (panel.bindConnection as () => void)();
  await Promise.resolve();
  panel.hass = { connection: secondConnection, callWS: async () => list("new") };
  (panel.bindConnection as () => void)();
  await vi.waitFor(() => expect(panel.jobs).toEqual(list("new").jobs));
  release(list("old"));
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(panel.jobs).toEqual(list("new").jobs);
  expect(firstUnsubscribe).toHaveBeenCalledOnce();
  expect(firstConnection.removeEventListener).toHaveBeenCalledOnce();
  (panel.detachConnection as () => void)();
  expect(secondUnsubscribe).toHaveBeenCalledOnce();
  expect(secondConnection.removeEventListener).toHaveBeenCalledOnce();
});

it("does not regress a newer revision when applying buffered changes", () => {
  const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
  const job = { id: "job", name: "New", revision: 5, status: "paused" } as DeferredJob;
  panel.jobs = [job];
  (panel.handlePush as (event: PushEvent) => void)({
    event: "job_updated",
    job: { ...job, name: "Stale", revision: 4 },
  });
  expect(panel.jobs).toEqual([job]);
});

it("refreshes on ready without cancelling a subscription being replayed by HA", async () => {
  const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
  Object.defineProperty(panel, "isConnected", { value: true });
  const unsubscribe = vi.fn();
  const subscribeMessage = vi.fn(async () => unsubscribe);
  const callWS = vi.fn(async () => ({ jobs: [], count: 0, more: false }));
  panel.hass = { connection: { subscribeMessage }, callWS };
  (panel.bindConnection as () => void)();
  await vi.waitFor(() => expect(callWS).toHaveBeenCalledOnce());
  (panel.onReady as () => void)();
  await vi.waitFor(() => expect(callWS).toHaveBeenCalledTimes(2));
  expect(subscribeMessage).toHaveBeenCalledOnce();
  expect(unsubscribe).not.toHaveBeenCalled();
  (panel.detachConnection as () => void)();
  expect(unsubscribe).toHaveBeenCalledOnce();
});

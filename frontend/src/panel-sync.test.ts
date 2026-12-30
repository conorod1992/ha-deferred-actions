import { beforeAll, describe, expect, it, vi } from "vitest";
import type { DeferredJob, PushEvent, QueueSummary } from "./types";

const registered = { "deferred-actions": {} };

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
  const firstList = vi.fn(() => pending);
  panel.hass = {
    connection: firstConnection,
    callWS: ({ type }: { type: string }) => type === "get_panels" ? registered : firstList(),
  };
  (panel.bindConnection as () => void)();
  await vi.waitFor(() => expect(firstList).toHaveBeenCalledOnce());
  panel.hass = {
    connection: secondConnection,
    callWS: ({ type }: { type: string }) => type === "get_panels" ? registered : list("new"),
  };
  (panel.bindConnection as () => void)();
  await vi.waitFor(() => expect(panel.jobs).toEqual(list("new").jobs));
  release(list("old"));
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(panel.jobs).toEqual(list("new").jobs);
  expect(firstUnsubscribe).toHaveBeenCalledOnce();
  expect(firstConnection.removeEventListener).toHaveBeenCalledTimes(2);
  (panel.detachConnection as () => void)();
  expect(secondUnsubscribe).toHaveBeenCalledOnce();
  expect(secondConnection.removeEventListener).toHaveBeenCalledTimes(2);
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

it("waits for the new HA instance to register before subscribing and refreshing once", async () => {
  vi.useFakeTimers();
  try {
    const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
    Object.defineProperty(panel, "isConnected", { value: true });
    const old = vi.fn();
    const current = vi.fn();
    const subscribeMessage = vi.fn().mockResolvedValueOnce(old).mockResolvedValueOnce(current);
    const list = vi.fn(async () => ({ jobs: [], count: 0, more: false }));
    let available = true;
    const callWS = ({ type }: { type: string }) =>
      type === "get_panels" ? (available ? registered : {}) : list();
    panel.hass = { connection: { subscribeMessage }, callWS };
    (panel.bindConnection as () => void)();
    await vi.advanceTimersByTimeAsync(0);
    expect(list).toHaveBeenCalledOnce();
    expect(subscribeMessage).toHaveBeenCalledWith(
      expect.any(Function),
      { type: "deferred_actions/subscribe" },
      { resubscribe: false },
    );
    available = false;
    (panel.onDisconnected as () => void)();
    (panel.onReady as () => void)();
    (panel.onReady as () => void)();
    await vi.advanceTimersByTimeAsync(700);
    expect(subscribeMessage).toHaveBeenCalledOnce();
    expect(list).toHaveBeenCalledOnce();
    available = true;
    await vi.advanceTimersByTimeAsync(1000);
    expect(list).toHaveBeenCalledTimes(2);
    expect(subscribeMessage).toHaveBeenCalledTimes(2);
    (panel.detachConnection as () => void)();
    expect(old).not.toHaveBeenCalled();
    expect(current).toHaveBeenCalledOnce();
  } finally {
    vi.useRealTimers();
  }
});

it("cancels the startup wait on disconnect and on panel removal", async () => {
  vi.useFakeTimers();
  try {
    const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
    Object.defineProperty(panel, "isConnected", { value: true });
    const subscribeMessage = vi.fn();
    const callWS = vi.fn(async () => ({}));
    panel.hass = { connection: { subscribeMessage, connected: false }, callWS };
    (panel.bindConnection as () => void)();
    expect(callWS).not.toHaveBeenCalled();
    for (const reset of ["onDisconnected", "detachConnection"]) {
      (panel.onReady as () => void)();
      await vi.advanceTimersByTimeAsync(0);
      expect(vi.getTimerCount()).toBe(1);
      (panel[reset] as () => void)();
      expect(vi.getTimerCount()).toBe(0);
    }
    await vi.runAllTimersAsync();
    expect(callWS).toHaveBeenCalledTimes(2);
    expect(subscribeMessage).not.toHaveBeenCalled();
  } finally {
    vi.useRealTimers();
  }
});

it("reports a missing panel after a bounded startup wait without sending custom commands", async () => {
  vi.useFakeTimers();
  try {
    const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
    Object.defineProperty(panel, "isConnected", { value: true });
    const subscribeMessage = vi.fn();
    const callWS = vi.fn<(message: { type: string }) => Promise<object>>().mockResolvedValue({});
    panel.hass = { connection: { subscribeMessage }, callWS };
    (panel.bindConnection as () => void)();
    await vi.advanceTimersByTimeAsync(130_000);
    expect((panel.queueError as { message?: string })?.message).toContain("Check integration setup");
    expect(callWS.mock.calls.length).toBeLessThan(32);
    expect(callWS.mock.calls.every(([msg]) => msg.type === "get_panels")).toBe(true);
    expect(subscribeMessage).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    (panel.detachConnection as () => void)();
  } finally {
    vi.useRealTimers();
  }
});

it("shows degraded storage on the initial snapshot and tracks health without a job event", async () => {
  const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
  panel.hass = { callWS: async () => ({ jobs: [], count: 0, more: false, storage_healthy: false }) };
  await (panel.refresh as () => Promise<void>)();
  expect(panel.storageHealthy).toBe(false);
  (panel.handlePush as (event: PushEvent) => void)({ event: "storage_health", storage_healthy: true });
  expect(panel.storageHealthy).toBe(true);
  expect(panel.jobs).toEqual([]);
});

it("never sends a pending old unsubscribe to the new socket", async () => {
  const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
  Object.defineProperty(panel, "isConnected", { value: true });
  const old = vi.fn();
  const current = vi.fn();
  let resolve!: (unsubscribe: () => void) => void;
  const waiting = new Promise((done) => { resolve = done; });
  const subscribeMessage = vi.fn().mockReturnValueOnce(waiting).mockResolvedValueOnce(current);
  const list = vi.fn(async () => ({ jobs: [], count: 0, more: false }));
  panel.hass = {
    connection: { subscribeMessage },
    callWS: ({ type }: {type: string}) => type === "get_panels" ? registered : list(),
  };
  (panel.bindConnection as () => void)();
  await vi.waitFor(() => expect(subscribeMessage).toHaveBeenCalledOnce());
  (panel.onDisconnected as () => void)();
  (panel.onReady as () => void)();
  await vi.waitFor(() => expect(list).toHaveBeenCalledOnce());
  resolve(old);
  await new Promise((done) => setTimeout(done, 0));
  expect(old).not.toHaveBeenCalled();
  (panel.detachConnection as () => void)();
  expect(current).toHaveBeenCalledOnce();
});

it.each(["not_loaded","unknown_command","unauthorized"])("handles a %s response during subscription", async (code) => {
  vi.useFakeTimers();
  try {
    const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
    Object.defineProperty(panel, "isConnected", { value: true });
    const unsubscribe = vi.fn();
    const subscribeMessage = vi.fn().mockRejectedValueOnce({code}).mockResolvedValueOnce(unsubscribe);
    const list = vi.fn(async () => ({ jobs: [], count: 0, more: false }));
    panel.hass = {
      connection: { subscribeMessage },
      callWS: ({type}: { type: string }) => type === "get_panels" ? registered : list(),
    };
    (panel.bindConnection as () => void)();
    await vi.advanceTimersByTimeAsync(1500);
    if (code === "unauthorized") {
      expect(subscribeMessage).toHaveBeenCalledOnce();
      expect(list).not.toHaveBeenCalled();
      expect((panel.queueError as { message?: string })?.message).toContain("administrator");
    } else {
      expect(subscribeMessage).toHaveBeenCalledTimes(2);
      expect(list).toHaveBeenCalledOnce();
      expect(panel.queueError).toBeUndefined();
    }
    expect(vi.getTimerCount()).toBe(0);
    (panel.detachConnection as () => void)();
  } finally {
    vi.useRealTimers();
  }
});

it.each(["not_loaded", "unknown_command", "unauthorized"])(
  "handles %s between subscription and the first queue snapshot", async (code) => {
    vi.useFakeTimers();
    try {
      const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
      Object.defineProperty(panel, "isConnected", { value: true });
      const unsubscribe = vi.fn();
      const subscribeMessage = vi.fn().mockResolvedValue(unsubscribe);
      const jobs = [{ id: "after-start", status: "paused", tags: [] }];
      const list = vi.fn().mockRejectedValueOnce({ code }).mockResolvedValue({ jobs, count: 1, more: false });
      panel.hass = {
        connection: { subscribeMessage },
        callWS: ({ type }: { type: string }) => type === "get_panels" ? registered : list(),
      };
      (panel.bindConnection as () => void)();
      await vi.advanceTimersByTimeAsync(1500);
      expect(subscribeMessage).toHaveBeenCalledOnce();
      if (code === "unauthorized") {
        expect(list).toHaveBeenCalledOnce();
        expect((panel.queueError as { message?: string })?.message).toContain("administrator");
      } else {
        expect(list).toHaveBeenCalledTimes(2);
        expect(panel.jobs).toEqual(jobs);
        expect(panel.queueError).toBeUndefined();
      }
      expect(vi.getTimerCount()).toBe(0);
      (panel.detachConnection as () => void)();
      expect(unsubscribe).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  },
);

it("does not overwrite a draft error while refreshing and clears only a recovered queue error", async () => {
  const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
  panel.editor = { mode: "yaml" };
  panel.error = "Fix this time";
  panel.errorDetails = "Unrelated form error";
  panel.hass = {
    callWS: vi.fn().mockRejectedValueOnce(new Error("Cannot list jobs")).mockResolvedValueOnce({ jobs: [] }),
  };
  await (panel.refresh as () => Promise<void>)();
  expect(panel.error).toBe("Fix this time");
  expect(panel.errorDetails).toBe("Unrelated form error");
  expect((panel.queueError as { message?: string })?.message).toContain("load");
  await (panel.refresh as () => Promise<void>)();
  expect(panel.error).toBe("Fix this time");
  expect(panel.queueError).toBeUndefined();
});

it.each(["disconnect", "recover", "timeout"])("bounds snapshot retries on %s", async (outcome) => {
  vi.useFakeTimers();
  try {
    const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
    const list = vi.fn().mockRejectedValue({ code: "not_loaded" });
    panel.hass = { callWS: list };
    await (panel.refresh as () => Promise<void>)();
    expect(vi.getTimerCount()).toBe(1);
    if (outcome === "disconnect") {
      (panel.onDisconnected as () => void)();
      await (panel.refresh as () => Promise<void>)();
    } else if (outcome === "recover") {
      list.mockResolvedValueOnce({ jobs: [], count: 0, more: false });
      (panel.handlePush as (event: PushEvent) => void)({ event: "queue_reloaded" });
    }
    await vi.advanceTimersByTimeAsync(130_000);
    if (outcome === "timeout") {
      expect(list.mock.calls.length).toBeLessThan(32);
      expect(panel.queueError).toBeDefined();
    } else {
      expect(panel.queueError).toBeUndefined();
      expect(list).toHaveBeenCalledTimes(outcome === "disconnect" ? 1 : 2);
    }
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});

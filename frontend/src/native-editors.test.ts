import { afterEach, describe, expect, it, vi } from "vitest";
import { editorCopy, editorDraft, loadEditors } from "./native-editors";
import type { HomeAssistant } from "./types";

describe("HA editor adapter", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const hass = { loadFragmentTranslation: async () => undefined } as unknown as HomeAssistant;

  it.each(["absent", "failed", "slow"])("waits for registration with %s card helpers", async (kind) => {
    vi.useFakeTimers();
    const whenDefined = vi.fn(() => new Promise((resolve) => setTimeout(resolve, 300)));
    vi.stubGlobal("customElements", { get: () => undefined, whenDefined });
    vi.stubGlobal("window", {
      loadCardHelpers: kind === "absent" ? undefined : () =>
        kind === "slow" ? new Promise(() => {}) : Promise.reject(Error("unavailable")),
    });
    const pending = loadEditors(hass);
    await vi.advanceTimersByTimeAsync(300);
    expect(await pending).toBe(true);
    expect(whenDefined).toHaveBeenCalledWith("ha-selector");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("bounds missing selectors and cancels obsolete attempts", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("customElements", { get: () => undefined, whenDefined: () => new Promise(() => {}) });
    vi.stubGlobal("window", {});
    const pending = loadEditors(hass);
    await vi.advanceTimersByTimeAsync(10000);
    expect(await pending).toBe(false);
    const controller = new AbortController();
    const retry = loadEditors(hass, controller.signal);
    await vi.advanceTimersByTimeAsync(1);
    controller.abort();
    expect(await retry).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("uses a stable isolated copy for HA's in-place migrations", () => {
    const draft: Record<string, unknown>[] = [{ action: "switch.turn_off" }];
    const native = editorCopy(draft);
    native[0]!.data = {};
    expect(editorCopy(draft)).toBe(native);
    const next = editorDraft(native);
    expect(next).not.toBe(native);
    expect(editorCopy(next)[0]).toBe(native[0]);
    expect(next[0]).not.toBe(native[0]);
    expect(draft).toEqual([{ action: "switch.turn_off" }]);
  });

  it("loads config translations before displaying native fields", async () => {
    let ready = false;
    const loadFragmentTranslation = vi.fn(async () => { ready = true; });
    const loadBackendTranslation = vi.fn();
    vi.stubGlobal("customElements", { get: (name: string) => ready && name === "ha-selector" });
    expect(await loadEditors({ loadFragmentTranslation, loadBackendTranslation } as unknown as HomeAssistant)).toBe(true);
    expect(loadFragmentTranslation).toHaveBeenCalledWith("config");
    expect(loadBackendTranslation).toHaveBeenCalledWith("services");
  });

  it("falls back when the selector or language resources are unavailable", async () => {
    vi.stubGlobal("customElements", { get: () => undefined });
    vi.stubGlobal("window", {});
    expect(await loadEditors({} as HomeAssistant)).toBe(false);
    expect(await loadEditors({ loadFragmentTranslation: async () => undefined } as unknown as HomeAssistant)).toBe(false);
    expect(await loadEditors({ loadFragmentTranslation: async () => { throw Error("offline"); } } as unknown as HomeAssistant)).toBe(false);
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { editorCopy, editorDraft, loadEditors } from "./native-editors";
import type { HomeAssistant } from "./types";

describe("HA editor adapter", () => {
  afterEach(() => vi.unstubAllGlobals());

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

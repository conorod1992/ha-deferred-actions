import { html, nothing } from "lit";
import type { HomeAssistant } from "./types";
import type { VisualTarget } from "./editor-model";

const selectors = {
  action: { action: {} },
  condition: { condition: {} },
  target: { target: {} },
  entity: { entity: { multiple: true } },
};
export type EditorKind = keyof typeof selectors;

async function prepareFields(hass: HomeAssistant, signal: AbortSignal): Promise<boolean> {
  if (!hass.loadFragmentTranslation) return false;
  try {
    await Promise.all([
      hass.loadFragmentTranslation("config"),
      hass.loadBackendTranslation?.("services"),
      hass.loadBackendTranslation?.("selector"),
    ]);
    if (signal.aborted) return false;
    if (customElements.get("ha-selector")) return true;
    // Direct panel navigation may have no Lovelace helpers. Registration
    // by HA itself is sufficient, even if a helper fails or never settles.
    const registered = customElements.whenDefined("ha-selector");
    void Promise.resolve().then(async () => {
      const helpers = await window.loadCardHelpers?.();
      if (helpers && !signal.aborted && !customElements.get("ha-selector"))
        await helpers.createCardElement({ type: "entities", entities: [] }).constructor.getConfigElement?.();
    }).catch(() => undefined);
    await registered;
    return !signal.aborted;
  } catch {
    return false;
  }
}

export async function loadEditors(hass: HomeAssistant, signal = new AbortController().signal): Promise<boolean> {
  if (signal.aborted) return false;
  const attempt = new AbortController();
  const cancel = () => attempt.abort();
  signal.addEventListener("abort", cancel);
  const timer = setTimeout(cancel, 10000);
  try {
    return await Promise.race([
      prepareFields(hass, attempt.signal),
      new Promise<false>((resolve) => attempt.signal.addEventListener("abort", () => resolve(false))),
    ]);
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", cancel);
    cancel();
  }
}

declare global {
  interface Window {
    loadCardHelpers?: () => Promise<{
      createCardElement(config: Record<string, unknown>): {
        constructor: { getConfigElement?(): Promise<unknown> };
      };
    }>;
  }
}

// HA normalizes parts of its input in place on mount. Keep the saved draft
// untouched until a value-changed event, even when toggling to YAML.
const copies = new WeakMap<object, object>();
export function editorCopy<T extends object>(value: T): T {
  if (!copies.has(value)) copies.set(value, structuredClone(value));
  return copies.get(value) as T;
}

export function editorDraft<T extends object>(native: T): T {
  const draft = structuredClone(native);
  // HA keys expanded rows by object identity. Hand it the same objects on
  // the next render so selecting a target does not close the editor.
  if (native) copies.set(draft, native);
  return draft;
}

export function nativeEditor<T extends object>(
  hass: HomeAssistant,
  kind: EditorKind,
  value: T,
  update: (next: T) => void,
  narrow: boolean,
) {
  return html`<ha-selector
    .hass=${hass}
    .narrow=${narrow}
    .selector=${selectors[kind]}
    .name=${kind}
    .value=${editorCopy(value)}
    @value-changed=${(event: CustomEvent<{ value: T }>) => {
      event.stopPropagation();
      update(editorDraft(event.detail.value));
    }}
  ></ha-selector>`;
}

const ids = (value: string | string[] | undefined): string[] =>
  value ? (Array.isArray(value) ? value : [value]) : [];

export function fallbackTarget(
  hass: HomeAssistant,
  target: VisualTarget,
  update: (next: VisualTarget) => void,
) {
  const sources = [
    [
      "entity_id",
      "Entities",
      Object.entries(hass.states ?? {}).map(([id, state]) => [id, state.attributes.friendly_name ?? id]),
    ],
    [
      "device_id",
      "Devices",
      Object.entries(hass.devices ?? {}).map(([id, device]) => [
        id,
        device.name_by_user ?? device.name ?? id,
      ]),
    ],
    ["area_id", "Areas", Object.entries(hass.areas ?? {}).map(([id, area]) => [id, area.name])],
  ] as const;
  return html`<div class="fallback-target">
    ${sources.map(([key, title, source]) => {
      const current = ids(target[key]);
      const options = new Map<string, string>(current.map((id) => [id, id]));
      for (const [id, name] of source) if (id && name) options.set(id, name);
      if (!options.size) return nothing;
      return html`<label
        >${title}<select
          multiple
          @change=${(event: Event) => {
            const selected = Array.from(
              (event.currentTarget as HTMLSelectElement).selectedOptions,
              (option) => option.value,
            );
            const next = { ...target };
            if (selected.length) next[key] = selected;
            else delete next[key];
            update(next);
          }}
        >
          ${Array.from(
            options,
            ([id, label]) =>
              html`<option value=${id} .selected=${current.includes(id)}>${label} (${id})</option>`,
          )}
        </select></label
      >`;
    })}
  </div>`;
}

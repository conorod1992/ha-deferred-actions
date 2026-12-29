import { dump, JSON_SCHEMA, load } from "js-yaml";

export type EditorList = Record<string, unknown>[];
export type VisualTarget = Partial<Record<"entity_id" | "device_id" | "area_id" | "floor_id" | "label_id", string | string[]>>;

export const toYaml = (value: EditorList): string =>
  dump(value, { schema: JSON_SCHEMA, noRefs: true, lineWidth: -1 });

export function fromYaml(value: string, conditions = false): EditorList {
  const parsed = value.trim() ? load(value, { schema: JSON_SCHEMA }) : [];
  const items = Array.isArray(parsed) ? parsed : [parsed];
  const result = items.map((item) => {
    if (conditions && typeof item === "string" && /{{|{%/.test(item)) {
      return { condition: "template", value_template: item };
    }
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new UserFacingError(conditions ? "Enter a condition or a list of conditions." : "Enter an action or a list of actions.");
    }
    return item;
  });
  // YAML aliases can otherwise introduce cycles that cannot be sent over WS.
  try {
    JSON.stringify(result, (_, item) => {
      if (typeof item === "number" && !Number.isFinite(item)) throw new TypeError();
      return item;
    });
  } catch {
    throw new UserFacingError("Remove circular references and non-finite numbers from the YAML.");
  }
  return result;
}

export class UserFacingError extends Error {}
export const friendlyError = (error: unknown): { message: string; details: string } => { const details = error instanceof Error ? error.message : String(error); const lower = details.toLowerCase(); if (lower.includes("expected_revision") || lower.includes("revision") || lower.includes("conflict")) return { message: "This action changed elsewhere. Close the editor, reopen it, and try again.", details }; if (lower.includes("permission") || lower.includes("unauthorized") || lower.includes("admin")) return { message: "You need administrator access to manage deferred actions.", details }; if (lower.includes("valid_until")) return { message: "‘Don’t run after’ must be later than the scheduled time.", details }; if (lower.includes("condition")) return { message: "One or more conditions are incomplete or invalid.", details }; if (lower.includes("sequence") || lower.includes("action")) return { message: "The action sequence is incomplete or invalid.", details }; return { message: "Home Assistant couldn’t save this deferred action.", details }; };
export const presentError = (error: unknown): { message: string; details?: string } => { if (error instanceof UserFacingError) return { message: error.message }; const friendly = friendlyError(error); return { message: friendly.message, ...(friendly.details === friendly.message ? {} : { details: friendly.details }) }; };

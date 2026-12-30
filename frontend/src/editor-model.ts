import { dump, JSON_SCHEMA, load } from "js-yaml";

export type EditorList = Record<string, unknown>[];
type Selectors = Partial<
  Record<"entity_id" | "device_id" | "area_id" | "floor_id" | "label_id", string | string[]>
>;
export type VisualTarget = Selectors & { exclude?: Selectors };

export function hasSelection(target: VisualTarget): boolean {
  return Object.entries(target).some(([kind, ids]) =>
    kind !== "exclude" && (typeof ids === "string" || Array.isArray(ids)) && ids.length > 0);
}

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
      throw new UserFacingError(
        conditions ? "Enter a condition or a list of conditions." : "Enter an action or a list of actions.",
      );
    }
    return item;
  });
  assertSendable(result);
  return result;
}

// Both native editor values and YAML pass through JavaScript numbers. Do
// not silently replace a long identifier or translate non-finite values to null.
export function assertSendable(value: unknown): void {
  try {
    JSON.stringify(value, (_, item) => {
      if (typeof item === "number") {
        if (!Number.isFinite(item)) throw new TypeError();
        if (Number.isInteger(item) && !Number.isSafeInteger(item)) {
          throw new UserFacingError(
            "This integer exceeds browser precision. Quote long identifiers as text or use an HA action for an exact number.",
          );
        }
      }
      return item;
    });
  } catch (error) {
    if (error instanceof UserFacingError) throw error;
    throw new UserFacingError("Remove circular references and non-finite numbers from the action or condition.");
  }
}

export class UserFacingError extends Error {}
function describeError(error: unknown, depth = 0): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && depth < 3) {
    const data = error as Record<string, unknown>;
    const detail = describeError(data.message ?? data.error ?? data.reason, depth + 1);
    const code = typeof data.code === "string" ? data.code : "";
    if (code && detail) return `${detail} (${code})`;
    if (detail || code) return detail || code;
    try {
      return JSON.stringify(error);
    } catch {
      return "";
    }
  }
  return "";
}

export const friendlyError = (error: unknown): { message: string; details: string } => {
  const details = describeError(error) || "No details were returned.";
  const lower = details.toLowerCase();
  let message = "Home Assistant couldn’t save this deferred action.";
  if (/revision/.test(lower))
    message = "This action changed elsewhere. Close the editor, reopen it, and try again.";
  else if (/permission|unauthorized|admin/.test(lower))
    message = "You need administrator access to manage deferred actions.";
  else if (/choose a target|target required|must specify.*(?:entity_id|device_id)/.test(lower))
    message = "Select a target in the action before saving.";
  else if (/job[_ ]key|same key/.test(lower)) message = "Check that the job key is available.";
  else if (/valid_until/.test(lower)) message = "‘Don’t run after’ must be later than the scheduled time.";
  else if (/invalid_time|execution time|execute_at/.test(lower))
    message = "Check the scheduled time and time zone.";
  else if (/storage|disk/.test(lower))
    message = "Home Assistant couldn’t confirm the save. Check storage before trying again.";
  else if (/condition/.test(lower)) message = "One or more conditions are incomplete or invalid.";
  else if (/sequence|action/.test(lower)) message = "The action sequence is incomplete or invalid.";
  return { message, details };
};

export const presentError = (error: unknown, operation: "save" | "load" = "save"): { message: string; details?: string } => {
  if (error instanceof UserFacingError) return { message: error.message };
  const friendly = friendlyError(error);
  if (operation === "load" && !/permission|unauthorized|admin/i.test(friendly.details)) {
    return { message: "Couldn’t load the deferred actions queue. Check Home Assistant and reconnect.", details: friendly.details };
  }
  return {
    message: friendly.message,
    ...(friendly.details === friendly.message ? {} : { details: friendly.details }),
  };
};

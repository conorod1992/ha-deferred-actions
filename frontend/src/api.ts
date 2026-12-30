import { assertSendable, type VisualTarget } from "./editor-model";
import type { DeferredJob, HomeAssistant, ListResponse, PushEvent } from "./types";

const command = <T>(hass: HomeAssistant, operation: string, data: Record<string, unknown> = {}): Promise<T> => {
  if (operation === "create" || operation === "update") assertSendable(data);
  return hass.callWS<T>({ type: `deferred_actions/${operation}`, data });
};

export async function listJobs(hass: HomeAssistant): Promise<ListResponse> {
  const page = (offset: number) => command<ListResponse>(hass, "list", { limit: 200, offset });
  const first = await page(0);
  if (!first.more) return first;
  const jobs = [...first.jobs];
  while (jobs.length < first.count) {
    const next = await page(jobs.length);
    // Offsets can shift during a mutation. Fall back once to a single
    // locked snapshot instead of mixing revisions or retrying indefinitely.
    if (!first.snapshot_id || next.snapshot_id !== first.snapshot_id || !next.jobs.length) {
      return command(hass, "list", { limit: null });
    }
    jobs.push(...next.jobs);
  }
  return { ...first, jobs, more: false };
}
export const createJob = (
  hass: HomeAssistant,
  data: Record<string, unknown>,
): Promise<{ job: DeferredJob }> => command(hass, "create", data);
export type ActionPair = { start: string; end: string; entities: string[]; explicit?: boolean; combined?: boolean };
export const runForOptions = (hass: HomeAssistant, target: VisualTarget): Promise<ActionPair[]> =>
  command(hass, "run_for_options", { target });
export const runFor = (hass: HomeAssistant, data: Record<string, unknown>): Promise<unknown> => {
  assertSendable(data);
  // The dialog keeps the error alongside the draft until corrected or dismissed.
  return hass.callService("deferred_actions", "run_for", data, undefined, false, true);
};
export const updateJob = (
  hass: HomeAssistant,
  data: Record<string, unknown>,
): Promise<{ job: DeferredJob }> => command(hass, "update", data);
export const operateJob = (
  hass: HomeAssistant,
  operation: string,
  jobId: string,
  data: Record<string, unknown> = {},
): Promise<{ job: DeferredJob }> => command(hass, operation, { job_id: jobId, ...data });
export const subscribeJobs = (
  hass: HomeAssistant,
  callback: (event: PushEvent) => void,
): Promise<() => void> =>
  // The HA socket becomes available before custom integrations. Register
  // explicitly once the new instance exposes our panel and WS commands.
  hass.connection.subscribeMessage(callback, { type: "deferred_actions/subscribe" }, { resubscribe: false });

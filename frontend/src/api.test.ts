import { describe, expect, it, vi } from "vitest";
import { createJob, runFor, updateJob } from "./api";
import type { HomeAssistant } from "./types";

describe("runFor", () => {
  it("requests the optional response from the Home Assistant service", async () => {
    const callService = vi.fn().mockResolvedValue({ response: { job: { id: "job-1" } } });
    const hass = { callService } as unknown as HomeAssistant;
    const data = {
      name: "Office heater timer",
      duration: { minutes: 30 },
      start_sequence: [{ action: "switch.turn_on", target: { entity_id: "switch.office" } }],
      end_sequence: [{ action: "switch.turn_off", target: { entity_id: "switch.office" } }],
    };

    await runFor(hass, data);

    expect(callService).toHaveBeenCalledWith("deferred_actions", "run_for", data, undefined, false, true);
  });
});

it("never submits native editor values the browser cannot encode exactly", () => {
  const callWS = vi.fn();
  const hass = { callWS } as unknown as HomeAssistant;
  for (const submit of [createJob, updateJob]) {
    expect(() => submit(hass, {sequence:[{data:{id:Number.MAX_SAFE_INTEGER + 2}}]})).toThrow(/integer/);
    expect(() => submit(hass, {sequence:[{data:{value:NaN}}]})).toThrow(/non-finite/);
  }
  expect(callWS).not.toHaveBeenCalled();
});

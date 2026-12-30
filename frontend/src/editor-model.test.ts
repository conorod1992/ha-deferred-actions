import { describe, expect, it } from "vitest";
import { fromYaml, toYaml, presentError, UserFacingError } from "./editor-model";

describe("visual action conversion", () => {
  it("round trips a multi-action sequence with HA targets and scalar data", () => {
    const sequence = [
      { action: "light.turn_on", target: { entity_id: ["light.office"], area_id: ["office"] }, data: { brightness_pct: 60 } },
      { action: "notify.mobile_app_phone", data: { message: "Heating started", enabled: true } },
    ];
    const visual = toYaml(sequence);
    expect(visual).toBeDefined();
    expect(fromYaml(visual!)).toEqual(sequence);
  });

  it("preserves the legacy service key while editing visually", () => {
    const visual = toYaml([{ service: "switch.turn_off", target: { entity_id: "switch.office" } }]);
    expect(fromYaml(visual!)).toEqual([{ service: "switch.turn_off", target: { entity_id: "switch.office" } }]);
  });

  it("preserves unsupported nodes in YAML", () => {
    const source = [{ action: "light.turn_on", data: { transition: { seconds: 2 } } }];
    const visual = toYaml(source);
    expect(fromYaml(visual)).toEqual(source);
  });

  it("losslessly round trips nested If, Choose, Repeat, Parallel, Delay, and Wait blocks", () => {
    const sequence = [{
      alias: "Top-level choice",
      choose: [{ alias: "At home", conditions: [{ condition: "zone", entity_id: "person.alex", zone: "zone.home" }], sequence: [
        { if: [{ condition: "sun", after: "sunset", after_offset: "-00:10:00" }], then: [{ action: "light.turn_on", target: { entity_id: "light.porch" } }], else: [{ delay: { seconds: 5 } }] },
        { repeat: { count: "{{ count }}", sequence: [{ wait_template: "{{ is_state('binary_sensor.ready', 'on') }}", timeout: 30, continue_on_timeout: false }] } },
      ] }],
      default: [{ parallel: [
        { action: "notify.alex", data: { message: "Away" } },
        { alias: "Lights", sequence: [{ action: "light.turn_off", target: { area_id: ["downstairs"] } }] },
      ] }],
    }];
    expect(fromYaml(toYaml(sequence))).toEqual(sequence);
  });

  it("preserves unsupported nested conditions without forcing the whole sequence to YAML", () => {
    const sequence = [{ if: [{ condition: "template", value_template: "{{ true }}" }], then: [{ action: "script.safe" }] }];
    const visual = toYaml(sequence);
    expect(fromYaml(visual)).toEqual(sequence);
  });

  it("preserves unchanged existing scalar action data losslessly", () => {
    const sequence = [{ action: "test.service", data: { code: "00123", literal: "true", count: 42, enabled: true, empty: null } }];
    expect(fromYaml(toYaml(sequence)!)).toEqual(sequence);
  });
});

describe("visual condition conversion", () => {
  it("round trips supported AND conditions", () => {
    const source = [
      { condition: "state", entity_id: "binary_sensor.home", state: "on" },
      { condition: "numeric_state", entity_id: "sensor.temperature", above: 18, below: 24 },
      { condition: "time", after: "08:00:00", before: "22:00:00", weekday: ["mon", "tue"] },
    ];
    expect(fromYaml(toYaml(source)!)).toEqual(source);
  });

  it("round trips a basic OR group", () => {
    const source = [{ condition: "or", conditions: [
      { condition: "state", entity_id: "person.alex", state: "home" },
      { condition: "state", entity_id: "person.sam", state: "home" },
    ] }];
    expect(fromYaml(toYaml(source)!)).toEqual(source);
  });

  it("round trips an explicit basic AND group", () => {
    const source = [{ condition: "and", conditions: [
      { condition: "state", entity_id: "person.alex", state: "home" },
      { condition: "time", after: "08:00:00" },
    ] }];
    expect(fromYaml(toYaml(source)!)).toEqual(source);
  });

  it("round trips nested logical, zone, sun, aliases, and unsupported conditions", () => {
    const source = [{ condition: "and", alias: "Safety", conditions: [
      { condition: "or", conditions: [{ condition: "zone", entity_id: "person.alex", zone: "zone.home" }, { condition: "sun", after: "sunset" }] },
      { condition: "not", conditions: [{ condition: "template", value_template: "{{ is_state('alarm_control_panel.home', 'triggered') }}" }] },
    ] }];
    expect(fromYaml(toYaml(source))).toEqual(source);
  });

  it("preserves unsupported options in YAML", () => {
    const source = [{ condition: "state", entity_id: "x", state: "on", for: { minutes: 5 } }];
    expect(fromYaml(toYaml(source))).toEqual(source);
  });
});

describe("editor helpers", () => {
  it("keeps scalar types and ISO-like strings", () => {
    const data = { code: "00123", literal: "true", count: 42, enabled: true, empty: null, date: "2026-01-02" };
    expect(fromYaml(toYaml([{ action: "probe.record", data }]))[0]?.data).toEqual(data);
  });

  it("normalizes single mappings and condition shorthand", () => {
    expect(fromYaml("action: switch.turn_on")).toEqual([{ action: "switch.turn_on" }]);
    expect(fromYaml("'{{ true }}'", true)).toEqual([{condition:"template", value_template:"{{ true }}"}]);
    expect(fromYaml("", true)).toEqual([]);
  });

  it("rejects malformed, cyclic or nonfinite input", () => {
    for (const yaml of ["3", "[", "hello", "- &a {data: *a}", "data: {value: .inf}"]) {
      expect(() => fromYaml(yaml)).toThrow();
    }
  });

  it("preserves future action fields and selectors on round trip", () => {
    const steps = [{ unknown: { nested: ["001", "true"] }, metadata: { editor: "future" }, target: { label_id: "attic" } }];
    expect(fromYaml(toYaml(steps))).toEqual(steps);
  });

  it("shows local validation errors verbatim", () => {
    expect(presentError(new UserFacingError("Duration must be greater than zero"))).toEqual({ message: "Duration must be greater than zero" });
  });

  it("keeps friendly backend errors and technical detail separate", () => {
    expect(presentError(new Error("expected_revision does not match"))).toEqual({
      message: "This action changed elsewhere. Close the editor, reopen it, and try again.",
      details: "expected_revision does not match",
    });
  });

  it("uses the fallback wording for generic backend errors", () => {
    expect(presentError(new Error("gateway exploded"))).toEqual({
      message: "Home Assistant couldn’t save this deferred action.",
      details: "gateway exploded",
    });
  });
});

describe("structured HA errors", () => {
  it.each([
    [{ code: "revision_conflict", message: "Expected revision 2" }, "changed elsewhere", "Expected revision 2"],
    [{ error: { code: "invalid_time", message: "valid_until is too early" } }, "Don’t run after", "valid_until"],
    [{ code: "storage_unavailable", message: "Disk full" }, "storage", "Disk full"],
    [{ code: "invalid_action", message: "Choose a target for switch.turn_off." }, "Select a target", "switch.turn_off"],
    [{ code: "unknown", message: "Message from HA" }, "save", "Message from HA"],
    [{ invalid: 123 }, "save", "123"],
  ])("formats %o for the active dialog", (error, message, detail) => {
    const presented = presentError(error);
    expect(presented.message).toContain(message);
    expect(presented.details).toContain(detail);
    expect(presented.details).not.toContain("[object Object]");
  });
});

it("rejects integers YAML would round silently and preserves quoted identifiers", () => {
  const unsafe = "9007199254740993";
  expect(() => fromYaml("action: probe.record\ndata: {external_id: " + unsafe + "}")).toThrow(/integer/i);
  const step = {action:"probe.record", data:{external_id:unsafe}};
  expect(fromYaml(toYaml([step]))).toEqual([step]);
});

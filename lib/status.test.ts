import { describe, expect, it } from "vitest";
import { countStatuses, getStatus, severityRank, statusLabel, worstStatus } from "./status";

// The limits are the same as in data/systems.ts.
const cpu = { warnHigh: 75, critHigh: 90 };
const temperature = { critLow: 5, warnLow: 10, warnHigh: 65, critHigh: 80 };
const uptime = { critLow: 99.0, warnLow: 99.5 };

describe("getStatus", () => {
  it("returns ok for a normal value", () => {
    // Arrange: cpu limits. Act: getStatus(42). Assert: "ok".
    expect(getStatus(42, cpu)).toBe("ok");
  });

  // Boundary value analysis: just below and exactly on every limit.
  it.each([
    { value: 74.9, expected: "ok" },
    { value: 75, expected: "warn" },
    { value: 89.9, expected: "warn" },
    { value: 90, expected: "crit" },
  ])("CPU $value → $expected (upper limits only)", ({ value, expected }) => {
    expect(getStatus(value, cpu)).toBe(expected);
  });

  it.each([
    { value: 99.0, expected: "crit" },
    { value: 99.1, expected: "warn" },
    { value: 99.5, expected: "warn" },
    { value: 99.6, expected: "ok" },
  ])("uptime $value → $expected (lower limits only)", ({ value, expected }) => {
    expect(getStatus(value, uptime)).toBe(expected);
  });

  it.each([
    { value: 5, expected: "crit" },
    { value: 5.1, expected: "warn" },
    { value: 10, expected: "warn" },
    { value: 10.1, expected: "ok" },
    { value: 64.9, expected: "ok" },
    { value: 65, expected: "warn" },
    { value: 79.9, expected: "warn" },
    { value: 80, expected: "crit" },
  ])("temperature $value → $expected (both sides)", ({ value, expected }) => {
    expect(getStatus(value, temperature)).toBe(expected);
  });

  it("returns ok when no limits are set", () => {
    expect(getStatus(9999)).toBe("ok");
    expect(getStatus(-9999, {})).toBe("ok");
  });
});

describe("statusLabel", () => {
  it("has a word for every status", () => {
    expect(statusLabel("ok")).toBe("OK");
    expect(statusLabel("warn")).toBe("Warning");
    expect(statusLabel("crit")).toBe("Critical");
  });
});

describe("countStatuses", () => {
  it("counts every status", () => {
    expect(countStatuses(["ok", "crit", "warn", "warn"])).toEqual({ ok: 1, warn: 2, crit: 1 });
  });

  it("returns zeros for an empty list", () => {
    expect(countStatuses([])).toEqual({ ok: 0, warn: 0, crit: 0 });
  });
});

describe("worstStatus", () => {
  it("returns the most severe status", () => {
    expect(worstStatus(["ok", "warn"])).toBe("warn");
    expect(worstStatus(["warn", "crit", "ok"])).toBe("crit");
  });

  it("treats an empty list as ok", () => {
    expect(worstStatus([])).toBe("ok");
  });
});

describe("severityRank", () => {
  it("ranks crit above warn above ok", () => {
    expect(severityRank("crit")).toBeGreaterThan(severityRank("warn"));
    expect(severityRank("warn")).toBeGreaterThan(severityRank("ok"));
  });
});

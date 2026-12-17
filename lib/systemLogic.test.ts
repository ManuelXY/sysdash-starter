import { describe, expect, it } from "vitest";
import type { Reading } from "./readings";
import {
  buildFilterQuery,
  filterByTitle,
  matchesQuery,
  parseSortKey,
  rateSystems,
  sortBy,
  sortReadings,
  sortSystems,
  splitTitle,
  type RatedSystem,
} from "./systemLogic";

// Object.freeze: whoever changes the input (e.g. .sort() without a copy)
// gets a TypeError here, so the test turns red.
// The data is chosen so that every sort order gives a DIFFERENT result;
// otherwise a mixed-up sort key would go unnoticed.
const systems: readonly RatedSystem[] = Object.freeze([
  { id: "a", title: "Backup", value: 10, unit: "%", status: "ok" },
  { id: "b", title: "Network", value: 50, unit: "%", status: "crit" },
  { id: "c", title: "Archive", value: 99, unit: "%", status: "warn" },
]);

const ids = (items: readonly { id: string }[]) => items.map((item) => item.id);

describe("sortSystems", () => {
  it("severity: puts crit first, then warn, then ok", () => {
    expect(ids(sortSystems(systems, "severity"))).toEqual(["b", "c", "a"]);
  });

  it("name: sorts alphabetically", () => {
    expect(ids(sortSystems(systems, "name"))).toEqual(["c", "a", "b"]); // Archive, Backup, Network
  });

  it("value: puts the highest value first", () => {
    expect(ids(sortSystems(systems, "value"))).toEqual(["c", "b", "a"]); // 99, 50, 10
  });

  it("does not change the input", () => {
    sortSystems(systems, "severity");
    sortSystems(systems, "name");
    expect(ids(systems)).toEqual(["a", "b", "c"]);
  });

  it("returns a new array for an empty list", () => {
    expect(sortSystems([], "severity")).toEqual([]);
  });
});

describe("sortBy (generic)", () => {
  // The same function for another type of list: plain objects with a number.
  const items = Object.freeze([{ n: 3 }, { n: 1 }, { n: 2 }]);

  it("sorts numbers ascending by default", () => {
    expect(sortBy(items, (item) => item.n).map((item) => item.n)).toEqual([1, 2, 3]);
  });

  it("sorts descending when asked", () => {
    expect(sortBy(items, (item) => item.n, "desc").map((item) => item.n)).toEqual([3, 2, 1]);
  });

  it("sorts text without caring about upper/lower case", () => {
    const words = Object.freeze(["banana", "Apple", "cherry"]);
    expect(sortBy(words, (word) => word)).toEqual(["Apple", "banana", "cherry"]);
  });
});

describe("sortReadings", () => {
  const readings: readonly Reading[] = Object.freeze([
    { id: "wind", title: "Wind", value: 12, unit: "km/h" },
    { id: "gust", title: "Wind gusts", value: null, unit: "km/h" },
    { id: "temp", title: "Temperature", value: 20, unit: "°C" },
  ]);

  it("value: puts a missing value (null) at the end", () => {
    expect(ids(sortReadings(readings, "value"))).toEqual(["temp", "wind", "gust"]);
  });

  it("severity: keeps the original order, but as a copy", () => {
    const result = sortReadings(readings, "severity");
    expect(ids(result)).toEqual(["wind", "gust", "temp"]);
    expect(result).not.toBe(readings);
  });
});

describe("filtering", () => {
  it("matches without caring about case and outer spaces", () => {
    expect(matchesQuery("CPU Load", "  cpu ")).toBe(true);
    expect(matchesQuery("CPU Load", "disk")).toBe(false);
  });

  it("an empty search keeps everything", () => {
    expect(filterByTitle(systems, "")).toHaveLength(3);
  });

  it("keeps only matching titles", () => {
    expect(ids(filterByTitle(systems, "arch"))).toEqual(["c"]);
  });
});

describe("rateSystems", () => {
  it("derives the status from value and limits", () => {
    const rated = rateSystems([
      { id: "cpu", title: "CPU", value: 91, unit: "%", limits: { warnHigh: 75, critHigh: 90 } },
      { id: "x", title: "No limits", value: 5, unit: "%" },
    ]);
    expect(rated.map((system) => system.status)).toEqual(["crit", "ok"]);
  });
});

describe("URL parameters", () => {
  it("falls back to severity for a missing or unknown sort key", () => {
    expect(parseSortKey(null)).toBe("severity");
    expect(parseSortKey("bogus")).toBe("severity");
    expect(parseSortKey("name")).toBe("name");
  });

  it("leaves out defaults and escapes special characters", () => {
    expect(buildFilterQuery("", "severity")).toBe("");
    expect(buildFilterQuery("cpu load", "name")).toBe("?q=cpu+load&sort=name");
  });
});

describe("splitTitle", () => {
  it("cuts the title around the match", () => {
    expect(splitTitle("Temperature", "PER")).toEqual({ before: "Tem", match: "per", after: "ature" });
  });

  it("returns the whole title when nothing matches", () => {
    expect(splitTitle("Disk", "zz")).toEqual({ before: "Disk", match: "", after: "" });
  });
});

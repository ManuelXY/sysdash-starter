import { afterEach, describe, expect, it, vi } from "vitest";
import { changeSinceOpen, getBitcoinStatus, loadBitcoin, parseBitcoin } from "./bitcoin";
import { FetchError } from "./http";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getBitcoinStatus", () => {
  it.each([
    { price: 50_000, expected: "ok" },
    { price: 49_999.99, expected: "warn" },
    { price: 30_000, expected: "warn" },
    { price: 29_999.99, expected: "crit" },
  ])("$price CHF → $expected", ({ price, expected }) => {
    expect(getBitcoinStatus(price)).toBe(expected);
  });
});

describe("changeSinceOpen", () => {
  it("computes the change in percent", () => {
    expect(changeSinceOpen(42_000, 40_000)).toBe(5);
    expect(changeSinceOpen(38_000, 40_000)).toBe(-5);
  });

  it("returns null when a value is missing or the opening price is 0", () => {
    expect(changeSinceOpen(null, 40_000)).toBeNull();
    expect(changeSinceOpen(42_000, null)).toBeNull();
    expect(changeSinceOpen(42_000, 0)).toBeNull();
  });
});

describe("parseBitcoin", () => {
  it("reads price (rounded) and change from the text fields", () => {
    const readings = parseBitcoin({
      error: [],
      result: { XXBTZCHF: { c: ["41295.6", "0.1"], o: "40000.0" } },
    });
    expect(readings).toEqual([
      { id: "price", title: "Bitcoin price", value: 41_296, unit: "CHF", status: "warn" },
      { id: "change", title: "Change since open", value: expect.closeTo(3.239, 3), unit: "%" },
    ]);
  });

  it("shows the price but no change when the opening price is missing", () => {
    const readings = parseBitcoin({ result: { XXBTZCHF: { c: ["60000"] } } });
    expect(readings[0]?.status).toBe("ok");
    expect(readings[1]?.value).toBeNull();
  });

  it.each([
    { name: "an empty result", data: { error: [], result: {} } },
    { name: "a missing price", data: { result: { XXBTZCHF: { o: "40000" } } } },
    { name: "a price that is not a number", data: { result: { XXBTZCHF: { c: ["n/a"] } } } },
    { name: "null", data: null },
    { name: "a string", data: "nonsense" },
  ])("returns an empty list for $name", ({ data }) => {
    expect(parseBitcoin(data)).toEqual([]);
  });
});

describe("loadBitcoin (error path)", () => {
  it("throws a FetchError when our route answers with an error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ error: "http" }, { status: 502 })),
    );
    await expect(loadBitcoin()).rejects.toThrow(FetchError);
    await expect(loadBitcoin()).rejects.toMatchObject({ kind: "http" });
  });
});

// fetch is replaced by a stand-in: the real Kraken API is never called.
import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubFetch(response: () => Response | Promise<Response>) {
  vi.stubGlobal("fetch", vi.fn(async () => response()));
}

describe("GET /api/bitcoin", () => {
  it("passes a good answer through", async () => {
    stubFetch(() => Response.json({ error: [], result: { XXBTZCHF: { c: ["41295.5"], o: "43060" } } }));
    const response = await GET();
    expect(response.status).toBe(200);
  });

  it("turns Kraken's error field into an error, even with HTTP 200", async () => {
    stubFetch(() => Response.json({ error: ["EQuery:Unknown asset pair"] }, { status: 200 }));
    const response = await GET();
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: "http" });
  });

  it("reports an HTTP error of the source", async () => {
    stubFetch(() => new Response("boom", { status: 500 }));
    const response = await GET();
    expect(response.status).toBe(502);
  });

  it("reports a rate limit as 429", async () => {
    stubFetch(() => new Response("slow down", { status: 429 }));
    const response = await GET();
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ error: "rate-limit" });
  });

  it("reports a network failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("fetch failed");
      }),
    );
    const response = await GET();
    expect(await response.json()).toEqual({ error: "network" });
  });

  it("reports an answer that is not JSON", async () => {
    stubFetch(() => new Response("<html>maintenance</html>", { status: 200 }));
    const response = await GET();
    expect(await response.json()).toEqual({ error: "invalid-data" });
  });
});

import type { KrakenResponse } from "@/lib/bitcoin";
import { errorResponse, FetchError, fetchWithTimeout, kindFromStatus } from "@/lib/http";

// Kraken ticker for bitcoin (XBT) in Swiss francs. No key needed.
const KRAKEN_URL = "https://api.kraken.com/0/public/Ticker?pair=XBTCHF";

// GET /api/bitcoin
// The browser calls this route; only the server talks to Kraken.
export async function GET(): Promise<Response> {
  try {
    const upstream = await fetchWithTimeout(KRAKEN_URL, 8_000);
    // fetch does not throw on 404/500, so we check the status ourselves.
    if (!upstream.ok) return errorResponse(kindFromStatus(upstream.status));

    const data = (await upstream.json()) as KrakenResponse | null;

    // Kraken reports errors in the field `error`, even with HTTP status 200.
    // A non-empty list means the request failed.
    if (Array.isArray(data?.error) && data.error.length > 0) {
      console.error("[SysDash] Kraken reported:", data.error);
      return errorResponse("http");
    }

    return Response.json(data);
  } catch (error) {
    // FetchError: timeout or network. Anything else: the body was not JSON.
    return errorResponse(error instanceof FetchError ? error.kind : "invalid-data");
  }
}

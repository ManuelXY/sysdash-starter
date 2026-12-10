import { fetchApi, FetchError } from "@/lib/http";
import { toNumber, type Reading } from "@/lib/readings";
import type { Status } from "@/lib/status";

// Type of the Kraken ticker answer. Only the fields we use are described
// (tolerant reader). Everything is optional, because we do not trust the shape.
// Note: Kraken sends numbers as text, e.g. c = ["71234.50000", "0.001"].
export type KrakenTicker = {
  c?: string[]; // c[0] = last trade price
  o?: string; // today's opening price
};

export type KrakenResponse = {
  error?: string[]; // errors are listed here, even with HTTP status 200
  result?: Record<string, KrakenTicker>; // key is the pair name, e.g. "XXBTZCHF"
};

// Pure function: status of the bitcoin price in CHF.
//   50 000 or more        -> ok
//   30 000 up to < 50 000 -> warn
//   below 30 000          -> crit
export function getBitcoinStatus(price: number): Status {
  if (price >= 50_000) return "ok";
  if (price >= 30_000) return "warn";
  return "crit";
}

// Pure function: change from the opening price to the last price in percent.
// Returns null when a value is missing or the opening price is 0.
export function changeSinceOpen(last: number | null, open: number | null): number | null {
  if (last === null || open === null || open === 0) return null;
  return ((last - open) / open) * 100;
}

// Pure function: turns the Kraken answer into tiles.
export function parseBitcoin(data: unknown): Reading[] {
  const response = data as KrakenResponse | null;

  // The pair name inside `result` can differ from the one we asked for,
  // so we simply take the first entry.
  const ticker = Object.values(response?.result ?? {})[0];

  // toNumber turns the text "71234.50000" into a number, or null if missing.
  const last = toNumber(ticker?.c?.[0]);
  const open = toNumber(ticker?.o);

  // Without a price there is nothing to show: empty list = empty state.
  if (last === null) return [];

  return [
    {
      id: "price",
      title: "Bitcoin price",
      value: Math.round(last),
      unit: "CHF",
      status: getBitcoinStatus(last),
    },
    // null (opening price missing) is shown as "no data" by the tile.
    { id: "change", title: "Change since open", value: changeSinceOpen(last, open), unit: "%" },
  ];
}

// The one function the app uses to get bitcoin data. It calls our own
// server route; the Kraken address is only known on the server.
export async function loadBitcoin(): Promise<Reading[]> {
  const response = await fetchApi("/api/bitcoin");

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new FetchError("invalid-data");
  }

  return parseBitcoin(data);
}

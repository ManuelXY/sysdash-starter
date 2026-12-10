"use client";

import RemoteSection from "@/components/RemoteSection";
import { loadBitcoin } from "@/lib/bitcoin";
import type { SortKey } from "@/lib/systemLogic";

type BitcoinSectionProps = {
  query: string;
  sortKey: SortKey;
};

// Check-in, variant D: bitcoin price in CHF from Kraken (JSON, no key).
export default function BitcoinSection({ query, sortKey }: BitcoinSectionProps) {
  return (
    <RemoteSection
      id="bitcoin"
      title="Bitcoin in CHF"
      load={loadBitcoin}
      query={query}
      sortKey={sortKey}
    />
  );
}

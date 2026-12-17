import Link from "next/link";
import Dashboard from "@/components/Dashboard";
import { systems } from "@/data/systems";
import { parseSortKey } from "@/lib/systemLogic";

type HomeProps = {
  // Next.js passes the query string of the URL, e.g. ?q=cpu&sort=name.
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// A query parameter can appear several times (?q=a&q=b); we take the first one.
function firstValue(value: string | string[] | undefined): string | null {
  return Array.isArray(value) ? (value[0] ?? null) : (value ?? null);
}

// Server component: it reads search and sorting from the URL and hands them,
// together with the starting data, to the dashboard. Because the server knows
// these values, it sends the finished dashboard as HTML: nothing jumps when
// the page loads (no layout shift) and the tiles are visible before any
// JavaScript has run.
export default async function Home({ searchParams }: HomeProps) {
  const params = await searchParams;

  return (
    <div className="mx-auto max-w-7xl p-4 md:p-8">
      <div className="mb-4 flex justify-end">
        <Link href="/login" className="text-sm font-semibold text-focus underline">
          Sign in
        </Link>
      </div>
      <Dashboard
        initialSystems={systems}
        initialQuery={firstValue(params.q) ?? ""}
        initialSortKey={parseSortKey(firstValue(params.sort))}
      />
    </div>
  );
}

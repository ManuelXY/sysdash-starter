"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Calls /api/logout to clear the session cookie, then returns to the login page.
export default function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    if (busy) return;
    setBusy(true);
    try {
      await fetch("/api/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={logout}
      aria-disabled={busy}
      className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-surface aria-disabled:opacity-60"
    >
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

// A small login form. It sends username and password to /api/login.
// The token never reaches this component: the server sets it as an
// httpOnly cookie, which the browser then sends on its own.
export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setError(null);

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      // 401 means wrong credentials; the route sends a message in { error }.
      if (!response.ok) {
        const data: unknown = await response.json().catch(() => null);
        const message = (data as { error?: unknown } | null)?.error;
        setError(typeof message === "string" ? message : "Login failed.");
        return;
      }

      // Logged in: go to the protected page. refresh() re-runs the server
      // component there so it sees the new cookie.
      router.push("/protected");
      router.refresh();
    } catch {
      setError("No connection to the server. Try again.");
    } finally {
      setSending(false);
    }
  }

  const inputStyle =
    "mt-2 block w-full rounded-md border border-ink-muted bg-surface px-4 py-2 text-ink";

  return (
    <main className="mx-auto max-w-sm p-4 md:p-8">
      <h1 className="text-2xl font-semibold text-ink">Sign in</h1>
      <p className="mt-2 text-sm text-ink-muted">Sign in to open the protected page.</p>

      <form onSubmit={handleSubmit} className="mt-8 rounded-md border border-line bg-surface p-6">
        <div>
          <label htmlFor="username" className="block text-sm font-medium text-ink">
            Username
          </label>
          <input
            id="username"
            type="text"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
            autoComplete="username"
            className={inputStyle}
          />
        </div>
        <div className="mt-4">
          <label htmlFor="password" className="block text-sm font-medium text-ink">
            Password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            autoComplete="current-password"
            className={inputStyle}
          />
        </div>

        <button
          type="submit"
          aria-disabled={sending}
          className="mt-6 w-full rounded-md bg-ink px-4 py-2 text-sm font-semibold text-surface aria-disabled:opacity-60"
        >
          {sending ? "Signing in…" : "Sign in"}
        </button>

        {error && (
          <p role="alert" className="mt-4 text-sm font-semibold text-crit">
            {error}
          </p>
        )}
      </form>
    </main>
  );
}

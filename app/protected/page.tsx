import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";

// A protected page. This is a SERVER component: the check runs on the server
// before any HTML is sent, so the content is never delivered without a valid
// token. Without a valid cookie it redirects to the login page.
export default async function ProtectedPage() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySession(token);

  if (!session) {
    redirect("/login");
  }

  return (
    <main className="mx-auto max-w-2xl p-4 md:p-8">
      <h1 className="text-2xl font-semibold text-ink">Protected area</h1>
      <p className="mt-2 text-ink">
        Signed in as <strong className="font-semibold">{session.sub}</strong>. Only visitors with a
        valid token can read this page.
      </p>

      <div className="mt-6 flex flex-wrap gap-4">
        <Link href="/" className="rounded-md border border-line px-4 py-2 text-sm font-semibold text-ink">
          Back to dashboard
        </Link>
        <LogoutButton />
      </div>
    </main>
  );
}

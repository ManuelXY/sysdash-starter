import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/lib/auth";

// POST /api/logout
// Removes the session cookie. After this the protected page is closed again.
export async function POST(): Promise<Response> {
  (await cookies()).delete(SESSION_COOKIE);
  return Response.json({ ok: true });
}

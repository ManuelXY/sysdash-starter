import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";

// GET /api/protected
// A route that only answers with a valid token. It reads the cookie, checks
// the signature, and returns 401 when the token is missing, forged or expired.
export async function GET(): Promise<Response> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await verifySession(token);

  if (!session) {
    return Response.json({ error: "Not authenticated." }, { status: 401 });
  }

  // Only reached with a valid token.
  return Response.json({ secret: "42 systems monitored", user: session.sub });
}

import { cookies } from "next/headers";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/auth";

// The only account. In a real app this would be a user store with hashed
// passwords; here it is a static check, just to see the JWT flow end to end.
// Both values come from the server environment, never from the code.
const USER = process.env.APP_USER ?? "admin";
const PASS = process.env.APP_PASSWORD;

// POST /api/login
// Checks username and password on the SERVER. On success it signs a JWT and
// stores it in an httpOnly cookie. The browser never sees the password check
// or the secret.
export async function POST(request: Request): Promise<Response> {
  if (!PASS) {
    return Response.json({ error: "Login is not configured." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const input = body as { username?: unknown; password?: unknown } | null;
  const username = typeof input?.username === "string" ? input.username : "";
  const password = typeof input?.password === "string" ? input.password : "";

  // Wrong user or password: 401 Unauthorized. Same message for both, so an
  // attacker cannot tell which part was wrong.
  if (username !== USER || password !== PASS) {
    return Response.json({ error: "Wrong username or password." }, { status: 401 });
  }

  // Correct: sign a token and set it as an httpOnly cookie.
  const token = await signSession(username);
  (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions());

  return Response.json({ user: username });
}

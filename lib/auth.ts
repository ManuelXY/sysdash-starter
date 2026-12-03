import { SignJWT, jwtVerify, type JWTPayload } from "jose";

// Name of the cookie that carries the session token.
export const SESSION_COOKIE = "session";

// How long a login stays valid.
const SESSION_MAX_AGE_SECONDS = 60 * 60; // 1 hour

// The secret used to sign and verify the token. It lives only on the server
// (process.env), never in the code or in the browser. jose needs it as bytes.
function secretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    // Fail loudly instead of signing with a weak or missing secret.
    throw new Error("JWT_SECRET is missing or too short (set it in .env.local).");
  }
  return new TextEncoder().encode(secret);
}

// What we store inside the token. Keep it small: a token is not secret
// (anyone can read the payload), only its signature is protected.
export type SessionPayload = JWTPayload & { sub: string };

// Signs a token for the given user. HS256 = symmetric signature with our secret.
// The payload is readable by anyone (e.g. on jwt.io); the signature is what
// stops someone from forging or changing it.
export async function signSession(user: string): Promise<string> {
  return new SignJWT({ sub: user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(secretKey());
}

// Verifies a token. Returns the payload when the signature and the expiry are
// valid, otherwise null. A wrong secret, a changed payload or an expired token
// all make jwtVerify throw, which we turn into null.
export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    return payload as SessionPayload;
  } catch {
    return null;
  }
}

// The options for the session cookie. httpOnly is the important one:
// JavaScript in the browser cannot read it, so an XSS payload cannot steal
// the token (that is why a token does not belong in localStorage).
export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

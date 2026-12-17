// Content-Security-Policy: tells the browser where scripts, styles, images and
// requests may come from. A safety net against XSS (OWASP A03/A05): even if
// foreign code got into the page, it could not load scripts from elsewhere,
// send data to another server or embed the page in a frame.
// 'unsafe-inline' for scripts is needed because Next.js puts small inline
// scripts into the HTML; a stricter policy would need a nonce per request.
// The dev server also needs 'unsafe-eval' for hot reload, the production
// build does not get it.
const isProduction = process.env.NODE_ENV === "production";

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProduction ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'", // the browser only talks to our own /api routes
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");

/** @type {import('next').NextConfig} */
const nextConfig = {
  // For Docker: Next.js puts a small, self-contained server under .next/standalone
  // (server.js plus only the node_modules that are really used).
  // Vercel handles this too and builds as usual.
  output: "standalone",

  // Do not tell attackers which framework runs here (no "X-Powered-By: Next.js").
  poweredByHeader: false,

  // Which commit is this? Baked in at BUILD time (not a secret).
  // The pipeline and Docker set GIT_SHA, Vercel provides VERCEL_GIT_COMMIT_SHA.
  env: {
    GIT_SHA: process.env.GIT_SHA ?? process.env.VERCEL_GIT_COMMIT_SHA ?? "local",
  },

  // Safe default headers (OWASP A05: Security Misconfiguration).
  async headers() {
    const headers = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Content-Security-Policy", value: contentSecurityPolicy },
    ];
    if (isProduction) {
      // Browsers only use HTTPS for this site for the next two years.
      // Only for the real deployment: on localhost it would just be noise.
      headers.push({ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" });
    }
    return [{ source: "/:path*", headers }];
  },
};

export default nextConfig;

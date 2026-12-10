/** @type {import('next').NextConfig} */
const nextConfig = {
  // For Docker: Next.js puts a small, self-contained server under .next/standalone
  // (server.js plus only the node_modules that are really used).
  // Vercel handles this too and builds as usual.
  output: "standalone",

  // Which commit is this? Baked in at BUILD time (not a secret).
  // The pipeline and Docker set GIT_SHA, Vercel provides VERCEL_GIT_COMMIT_SHA.
  env: {
    GIT_SHA: process.env.GIT_SHA ?? process.env.VERCEL_GIT_COMMIT_SHA ?? "local",
  },

  // A few safe default headers (OWASP A05: Security Misconfiguration).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;

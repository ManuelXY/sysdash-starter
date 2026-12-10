// GET /api/health: sign of life for operations and the pipeline.
// The smoke test after a deploy calls this route: 200 means the app is running.
// Deliberately without secrets and without calls to external APIs, so it still
// answers when one of the data sources hangs.
export const dynamic = "force-dynamic";

export function GET(): Response {
  return Response.json({
    status: "ok",
    // Commit hash of the running version, baked in at build time
    // (see next.config.mjs). Shows from outside whether the newest version is live.
    commit: process.env.GIT_SHA,
    time: new Date().toISOString(),
  });
}

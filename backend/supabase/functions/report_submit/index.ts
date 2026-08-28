// Edge function stub (Phase 2): accept a crowd report, snap to nearest road,
// stamp reputation weight, and upsert the dynamic asset. Wired behind
// LIVE_BACKEND_ENABLED — not deployed in Phase 1 (Plan A §6.1, §14.1a).
//
// deno-lint-ignore-file
export default async function handler(req: Request): Promise<Response> {
  if (req.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405 });
  }
  // TODO(phase-2): validate device, rate-limit, weight by reputation, upsert asset.
  return new Response(
    JSON.stringify({ ok: false, reason: "crowd reporting disabled in Phase 1" }),
    { status: 503, headers: { "content-type": "application/json" } },
  );
}

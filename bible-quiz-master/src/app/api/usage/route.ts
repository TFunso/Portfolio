import type { NextRequest } from "next/server";
import { GAMES, USAGE_EVENTS } from "@/lib/analytics";
import { recordSource } from "@/lib/server-sources";
import { clientIp, json, limiter, readJson } from "@/lib/http";
import { adminSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const limited = limiter(300, 10 * 60_000); // shared Wi-Fi in churches and schools

/** Anonymous counters: a game was started, or a player came back within 7 days of their first game. */
export async function POST(req: NextRequest) {
  const body = await readJson<{ event?: unknown; game?: unknown; from?: unknown }>(req, 500);
  // Someone opened a tagged link from a post.
  if (body?.event === "visit") {
    const db = adminSupabase();
    if (db && !limited(clientIp(req))) await recordSource(db, body.from, "visit");
    return json({ ok: true });
  }
  const event = USAGE_EVENTS.find((e) => e === body?.event);
  const game = GAMES.find((g) => g === body?.game);
  if (!event || !game) return json({ ok: false }, 400);
  const db = adminSupabase();
  if (!db) return json({ ok: true, stored: false });
  if (limited(clientIp(req))) return json({ ok: true, stored: false });
  const { error } = await db.rpc("record_usage", { p_event: event, p_game: game });
  if (event === "started") await recordSource(db, body?.from, "started");
  return json({ ok: !error, stored: !error });
}

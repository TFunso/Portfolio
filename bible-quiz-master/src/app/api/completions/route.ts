import type { NextRequest } from "next/server";
import { BANDS, GAMES } from "@/lib/analytics";
import { recordSource } from "@/lib/server-sources";
import { clientIp, json, limiter, readJson } from "@/lib/http";
import { adminSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const limited = limiter(300, 10 * 60_000); // shared Wi-Fi in churches and schools

/** Anonymous finished-game counter: which game, a score range, and whether it was the player's first. */
export async function POST(req: NextRequest) {
  const body = await readJson<{ game?: unknown; score?: unknown; first?: unknown; from?: unknown }>(req, 500);
  const game = GAMES.find((g) => g === body?.game);
  const band = BANDS.find((b) => b === body?.score);
  if (!game || !band) return json({ ok: false }, 400);
  const db = adminSupabase();
  if (!db) return json({ ok: true, stored: false });
  if (limited(clientIp(req))) return json({ ok: true, stored: false });
  const { error } = await db.rpc("record_completion", { p_game: game, p_band: band, p_first: body?.first === true });
  await recordSource(db, body?.from, "finished", ...(body?.first === true ? (["first_finished"] as const) : []));
  return json({ ok: !error, stored: !error });
}

import type { NextRequest } from "next/server";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { addDays, boardDay, weekOf } from "@/lib/leaderboard/logic";
import { boardStore } from "@/lib/leaderboard/store";
import { requireRole } from "@/lib/staff";

export const dynamic = "force-dynamic";

/** Names on this week's and last week's boards, for the admin to check. */
export async function GET() {
  const allowed = await requireRole(["admin"]);
  if (allowed instanceof Response) return allowed;
  const s = boardStore()!;
  const week = weekOf(boardDay(new Date()));
  try {
    const [now, last] = await Promise.all([s.standings(week, 1000), s.standings(addDays(week, -7), 1000)]);
    const names = new Map([...now.rows, ...last.rows].map((r) => [r.id, r.name]));
    return json({ players: [...names].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name)) });
  } catch {
    return fail("The leaderboard tables aren't set up yet.", 503);
  }
}

/** Remove a name from the board (or put it back). */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return fail("Bad origin.", 403);
  const allowed = await requireRole(["admin"]);
  if (allowed instanceof Response) return allowed;
  const body = await readJson<{ id?: unknown; hidden?: unknown }>(req, 500);
  if (!body || typeof body.id !== "string") return fail("Invalid request.", 400);
  await boardStore()!.setHidden(body.id, body.hidden !== false);
  return json({ ok: true });
}

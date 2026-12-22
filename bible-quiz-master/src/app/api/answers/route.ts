import type { NextRequest } from "next/server";
import { clientIp, json, limiter, readJson } from "@/lib/http";
import { bank } from "@/lib/server-bank";
import { adminSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const ids = new Set(bank.map((q) => q.id));
const limited = limiter(1000, 10 * 60_000); // shared Wi-Fi in churches and schools

/**
 * Anonymous per-question answer counts. They show which questions are hard, and flag possible
 * errors (a question almost everyone "gets wrong" often has a wrong answer key).
 */
export async function POST(req: NextRequest) {
  const db = adminSupabase();
  if (!db) return json({ ok: true, stored: false });
  if (limited(clientIp(req))) return json({ ok: true, stored: false });
  const body = await readJson<unknown[]>(req, 20_000);
  if (!Array.isArray(body)) return json({ ok: false }, 400);
  const items = body
    .slice(0, 120)
    .filter((x): x is { id: string; correct: boolean } => !!x && typeof x === "object" && ids.has((x as { id: string }).id) && typeof (x as { correct: unknown }).correct === "boolean")
    .map(({ id, correct }) => ({ id, correct }));
  if (!items.length) return json({ ok: true, stored: false });
  const { error } = await db.rpc("record_answers", { items });
  return json({ ok: !error, stored: !error });
}

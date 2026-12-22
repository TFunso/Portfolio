import type { NextRequest } from "next/server";
import { cleanText, clientIp, disabled, fail, json, limiter, readJson } from "@/lib/http";
import { bank } from "@/lib/server-bank";
import { adminSupabase, currentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const ids = new Set(bank.map((q) => q.id));
const limited = limiter(40, 60 * 60_000);

/** "Report a problem" on a question. Reviewers see these on the admin page. */
export async function POST(req: NextRequest) {
  const db = adminSupabase();
  if (!db) return disabled();
  if (limited(clientIp(req))) return fail("Thanks! You've sent a lot of reports; please try again later.", 429);
  const body = await readJson<{ questionId?: unknown; message?: unknown }>(req, 4000);
  const questionId = cleanText(body?.questionId, 20);
  const message = cleanText(body?.message, 500);
  if (!ids.has(questionId)) return fail("Unknown question.", 400);
  if (message.length < 3) return fail("Please say what's wrong.", 400);
  const user = await currentUser().catch(() => null);
  const { error } = await db.from("question_reports").insert({ question_id: questionId, message, user_id: user?.id ?? null });
  if (error) return fail("Could not send the report.", 500);
  return json({ ok: true });
}

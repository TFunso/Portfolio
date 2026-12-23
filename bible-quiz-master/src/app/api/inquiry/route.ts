import type { NextRequest } from "next/server";
import { isEmail } from "@/lib/email";
import { cleanText, clientIp, fail, json, limiter, readJson, sameOrigin } from "@/lib/http";
import { recordSource } from "@/lib/server-sources";
import { cleanSource } from "@/lib/sources";
import { adminSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const limited = limiter(5, 60 * 60_000);

/** A church or school asks about competitions or a demo. Stored for the admin page; nothing is emailed. */
export async function POST(req: NextRequest) {
  const db = adminSupabase();
  if (!db) return fail("The form isn't available yet.", 503);
  if (!sameOrigin(req)) return fail("Bad origin.", 403);
  if (limited(clientIp(req))) return fail("Too many requests. Try again later.", 429);
  const body = await readJson<Record<string, unknown> & { from?: { source?: unknown; content?: unknown } }>(req, 6000);
  if (body?.website) return json({ ok: true }); // hidden field: only bots fill it in
  const row = {
    name: cleanText(body?.name, 100),
    email: cleanText(body?.email, 201),
    church: cleanText(body?.church, 150),
    city: cleanText(body?.city, 80),
    state: cleanText(body?.state, 40),
    message: cleanText(body?.message, 2000),
  };
  if (!row.name || !row.church || !isEmail(row.email)) return fail("Add your name, church or school and a valid email.", 400);
  const from = cleanSource(body?.from?.source, body?.from?.content);
  const { error } = await db.from("church_inquiries").insert({ ...row, source: from?.source ?? "direct", source_content: from?.content ?? "" });
  if (error) return fail("We couldn't save that. Please try again, or email us.", 500);
  await recordSource(db, from, "inquiry");
  return json({ ok: true });
}

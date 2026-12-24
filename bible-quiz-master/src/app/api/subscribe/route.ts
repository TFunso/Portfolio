import type { NextRequest } from "next/server";
import { emailEnabled, isEmail, requestSubscription } from "@/lib/email";
import { cleanText, clientIp, fail, json, limiter, readJson, sameOrigin } from "@/lib/http";
import { recordSource } from "@/lib/server-sources";
import { adminSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const limited = limiter(10, 60 * 60_000);

/** Asks for the free PDF. Only the form calls this; creating an account never subscribes anyone. */
export async function POST(req: NextRequest) {
  if (!emailEnabled()) return fail("Email sign-up isn't available yet.", 503);
  if (!sameOrigin(req)) return fail("Bad origin.", 403);
  if (limited(clientIp(req))) return fail("Too many requests. Try again later.", 429);
  const body = await readJson<{ email?: unknown; consent?: unknown; website?: unknown; from?: unknown }>(req, 1000);
  // "website" is a hidden field people never see; only form-filling bots complete it.
  if (body?.website) return json({ ok: true });
  const email = cleanText(body?.email, 201).toLowerCase();
  if (!isEmail(email)) return fail("Enter a valid email address.", 400);
  if (body?.consent !== true) return fail("Tick the box to say we may email you.", 400);
  const sent = await requestSubscription(email, `${req.nextUrl.origin}/free-questions?confirmed=1`);
  if (!sent) return fail("We couldn't send the email just now. Please try again.", 502);
  const db = adminSupabase();
  if (db) await recordSource(db, body?.from, "subscribe");
  return json({ ok: true });
}

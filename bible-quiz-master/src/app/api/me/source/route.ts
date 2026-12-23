import type { NextRequest } from "next/server";
import { json, readJson, sameOrigin } from "@/lib/http";
import { recordSource } from "@/lib/server-sources";
import { cleanSource } from "@/lib/sources";
import { adminSupabase, currentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Counts a new account against the post it came from. Only an account created in the last day,
 * and only once: the source is written to the profile, and a second call finds it already set.
 */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json({ ok: false }, 403);
  const db = adminSupabase();
  const user = await currentUser().catch(() => null);
  if (!db || !user) return json({ ok: true, counted: false });
  const body = await readJson<{ from?: { source?: unknown; content?: unknown } }>(req, 500);
  const from = cleanSource(body?.from?.source, body?.from?.content) ?? { source: "direct", content: "" };
  const { data } = await db
    .from("profiles")
    .update({ source: from.source, source_content: from.content })
    .eq("id", user.id)
    .is("source", null)
    .gte("created_at", new Date(Date.now() - 86_400_000).toISOString())
    .select("id");
  const counted = Boolean(data?.length);
  if (counted) await recordSource(db, from, "signup");
  return json({ ok: true, counted });
}

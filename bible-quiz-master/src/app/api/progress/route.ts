import type { NextRequest } from "next/server";
import { disabled, fail, json, readJson, sameOrigin } from "@/lib/http";
import { mergeProgress, normalizeProgress } from "@/lib/progress";
import { adminSupabase, currentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** The signed-in player's saved progress (or null if they have none yet). */
export async function GET() {
  const db = adminSupabase();
  if (!db) return disabled();
  const user = await currentUser();
  if (!user) return fail("Sign in to load saved progress.", 401);
  const { data, error } = await db.from("progress").select("data").eq("user_id", user.id).maybeSingle();
  if (error) return fail("Could not load progress.", 500);
  return json({ progress: data?.data ?? null });
}

/** Saves progress. Merged with what is already saved, so two devices never undo each other. */
export async function PUT(req: NextRequest) {
  const db = adminSupabase();
  if (!db) return disabled();
  if (!sameOrigin(req)) return fail("Bad origin.", 403);
  const user = await currentUser();
  if (!user) return fail("Sign in to save progress.", 401);
  const body = await readJson(req, 400_000);
  if (!body || typeof body !== "object") return fail("Invalid progress.", 400);
  const incoming = normalizeProgress(body);
  const { data: existing } = await db.from("progress").select("data").eq("user_id", user.id).maybeSingle();
  const merged = existing?.data ? mergeProgress(normalizeProgress(existing.data), incoming) : incoming;
  const { error } = await db.from("progress").upsert({ user_id: user.id, data: merged, updated_at: new Date().toISOString() });
  if (error) return fail("Could not save progress.", 500);
  return json({ ok: true });
}

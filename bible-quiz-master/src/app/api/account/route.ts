import type { NextRequest } from "next/server";
import { disabled, fail, json, sameOrigin } from "@/lib/http";
import { adminSupabase, currentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Deletes the signed-in account and everything linked to it (progress, purchases' link,
 * reviews' link). Required so players and parents can remove their data.
 */
export async function DELETE(req: NextRequest) {
  const db = adminSupabase();
  if (!db) return disabled();
  if (!sameOrigin(req)) return fail("Bad origin.", 403);
  const user = await currentUser();
  if (!user) return fail("Not signed in.", 401);
  const { error } = await db.auth.admin.deleteUser(user.id);
  if (error) return fail("Could not delete the account. Please contact us.", 500);
  return json({ ok: true });
}

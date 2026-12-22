import "server-only";
import { disabled, fail } from "./http";
import { adminSupabase, currentUser, roleOf, type Role, type SessionUser } from "./supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";

type Allowed = { db: SupabaseClient; user: SessionUser; role: Role };

/** Returns the database and user when the signed-in user has one of the roles, else an error response. */
export async function requireRole(roles: Role[]): Promise<Allowed | Response> {
  const db = adminSupabase();
  if (!db) return disabled();
  const user = await currentUser();
  if (!user) return fail("Sign in first.", 401);
  const role = await roleOf(user);
  if (!roles.includes(role)) return fail("You don't have access to this.", 403);
  return { db, user, role };
}

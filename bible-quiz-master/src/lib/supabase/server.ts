import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { SUPABASE_PUBLIC_KEY, SUPABASE_URL, supabaseEnabled } from "./config";

/** Reads the signed-in user's session from cookies. Null when Supabase is not configured. */
export function sessionSupabase(): SupabaseClient | null {
  if (!supabaseEnabled()) return null;
  const store = cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          /* called from a Server Component, where cookies are read-only; middleware refreshes them */
        }
      },
    },
  });
}

const SECRET = () => process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
export const adminEnabled = () => supabaseEnabled() && Boolean(SECRET());

let admin: SupabaseClient | null = null;
/**
 * Server-only client with full database access. Every table has row level security turned on
 * with no public policies, so the browser can never read or write tables directly; all data
 * goes through this app's API routes, which check who is asking.
 */
export function adminSupabase(): SupabaseClient | null {
  if (!adminEnabled()) return null;
  admin ??= createClient(SUPABASE_URL, SECRET(), { auth: { persistSession: false, autoRefreshToken: false } });
  return admin;
}

export interface SessionUser {
  id: string;
  email: string;
}

/** The signed-in user, checked with Supabase Auth (not just decoded from the cookie). */
export async function currentUser(): Promise<SessionUser | null> {
  const sb = sessionSupabase();
  if (!sb) return null;
  const { data, error } = await sb.auth.getUser();
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? "" };
}

export type Role = "player" | "reviewer" | "admin";

/** Admins come from ADMIN_EMAILS (comma separated) or the profiles table; reviewers from the table. */
export async function roleOf(user: SessionUser | null): Promise<Role> {
  if (!user) return "player";
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (user.email && admins.includes(user.email.toLowerCase())) return "admin";
  const db = adminSupabase();
  if (!db) return "player";
  const { data } = await db.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return (data?.role as Role) ?? "player";
}

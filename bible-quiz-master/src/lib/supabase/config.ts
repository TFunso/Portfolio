/**
 * Supabase settings. Everything that needs the database is switched off until these are set,
 * so the site keeps working (device-only progress, stateless access codes) without them.
 * Supabase's newer "publishable"/"secret" key names and the older "anon"/"service_role"
 * names both work.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_PUBLIC_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const supabaseEnabled = () => Boolean(SUPABASE_URL && SUPABASE_PUBLIC_KEY);

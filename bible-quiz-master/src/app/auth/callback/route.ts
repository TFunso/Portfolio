import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { sessionSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Only same-site paths, so the link can't bounce someone to another website. */
const safeNext = (v: string | null) => (v && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : "/account");

/**
 * The sign-in link in the email lands here. Handles both forms Supabase can send:
 * ?code=... (the default; must be opened in the browser that asked for the link) and
 * ?token_hash=...&type=email (the recommended email template; works in any browser).
 */
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const next = safeNext(url.searchParams.get("next"));
  const sb = sessionSupabase();
  const to = (path: string) => NextResponse.redirect(new URL(path, url.origin));
  if (!sb) return to("/");

  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = (url.searchParams.get("type") ?? "email") as EmailOtpType;
  const { error } = code
    ? await sb.auth.exchangeCodeForSession(code)
    : tokenHash
      ? await sb.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error("missing code") };
  return to(error ? "/account?error=link" : next);
}

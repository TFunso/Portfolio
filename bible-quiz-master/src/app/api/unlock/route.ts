import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_DAYS, COOKIE, codeId, createToken } from "@/lib/access";
import { clientIp, limiter, readJson, sameOrigin } from "@/lib/http";
import { adminSupabase, currentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// Codes are 8 random characters plus a signature, so guessing is hopeless anyway; this just slows scripts.
const limited = limiter(40, 10 * 60_000);
const MAX_DEVICES = Math.max(1, Number(process.env.CODE_MAX_DEVICES ?? 3));

const MESSAGES: Record<string, [string, number]> = {
  revoked: ["This code has been turned off. If you bought the ebook, contact us with your receipt.", 403],
  expired: ["This code's year of access has ended.", 410],
  linked_other: ["This code is already linked to another account.", 409],
  needs_account: ["This code is linked to an account. Sign in to that account to use it on this device.", 409],
  device_limit: [`This code has already been used on ${MAX_DEVICES} devices. Create a free account and enter the code again: it will then work on every device you sign in on.`, 409],
};

function grant(expiresAt: string, linked: boolean) {
  const res = NextResponse.json({ ok: true, plan: "premium", expiresAt, linked });
  res.cookies.set(COOKIE, createToken({ plan: "premium", expiresAt }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
  });
  return res;
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ ok: false, error: "Bad origin." }, { status: 403 });
  if (limited(clientIp(req))) return NextResponse.json({ ok: false, error: "Too many attempts. Try again in a few minutes." }, { status: 429 });
  const body = await readJson<{ code?: unknown }>(req, 2000);
  const id = codeId(typeof body?.code === "string" ? body.code.slice(0, 40) : "");
  if (!id) return NextResponse.json({ ok: false, error: "That code is not valid. Check it against your ebook or receipt." }, { status: 400 });

  const db = adminSupabase();
  // Without a database, codes are checked by signature only (each device gets a year from now).
  if (!db) return grant(new Date(Date.now() + ACCESS_DAYS * 86400_000).toISOString(), false);

  const user = await currentUser().catch(() => null);
  const { data: result, error } = await db.rpc("redeem_code", { p_code_id: id, p_user: user?.id ?? null, p_max_devices: MAX_DEVICES, p_days: ACCESS_DAYS });
  if (error) return NextResponse.json({ ok: false, error: "Could not check the code right now. Please try again." }, { status: 500 });
  if (result !== "ok") {
    const [message, status] = MESSAGES[result as string] ?? ["That code can't be used.", 400];
    return NextResponse.json({ ok: false, error: message, reason: result }, { status });
  }
  // A year from the code's first use, so re-entering it never extends access.
  const { data: row } = await db.from("access_codes").select("first_redeemed_at").eq("code_id", id).maybeSingle();
  const first = row?.first_redeemed_at ? new Date(row.first_redeemed_at).getTime() : Date.now();
  const expiresAt = new Date(first + ACCESS_DAYS * 86400_000);
  if (expiresAt < new Date()) return NextResponse.json({ ok: false, error: "This code's year of access has ended." }, { status: 410 });
  return grant(expiresAt.toISOString(), Boolean(user));
}

export function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE);
  return res;
}

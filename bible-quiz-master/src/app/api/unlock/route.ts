import { NextRequest, NextResponse } from "next/server";
import { ACCESS_DAYS, COOKIE, createToken, verifyCode } from "@/lib/access";

export const dynamic = "force-dynamic";

// Basic per-instance throttle against code guessing. Use a shared store (e.g. Upstash) at scale.
const attempts = new Map<string, { count: number; since: number }>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 10;

function throttled(ip: string): boolean {
  const now = Date.now();
  const a = attempts.get(ip);
  if (!a || now - a.since > WINDOW_MS) {
    attempts.set(ip, { count: 1, since: now });
    return false;
  }
  a.count++;
  return a.count > MAX_ATTEMPTS;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (throttled(ip)) return NextResponse.json({ ok: false, error: "Too many attempts. Try again in a few minutes." }, { status: 429 });
  const body = (await req.json().catch(() => ({}))) as { code?: unknown };
  const code = typeof body.code === "string" ? body.code.slice(0, 40) : "";
  if (!verifyCode(code)) return NextResponse.json({ ok: false, error: "That code is not valid. Check it against your ebook or receipt." }, { status: 400 });

  const expiresAt = new Date(Date.now() + ACCESS_DAYS * 86400_000).toISOString();
  const res = NextResponse.json({ ok: true, plan: "premium", expiresAt });
  res.cookies.set(COOKIE, createToken({ plan: "premium", expiresAt }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
  });
  return res;
}

export function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE);
  return res;
}

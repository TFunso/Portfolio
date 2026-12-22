import "server-only";
import { NextResponse, type NextRequest } from "next/server";

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
export const fail = (error: string, status: number) => json({ ok: false, error }, status);
export const disabled = () => fail("Accounts are not set up on this site yet.", 503);

/** Client IP as seen by the hosting proxy. */
export const clientIp = (req: NextRequest) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

/**
 * Small per-instance rate limiter. Serverless instances do not share memory, so this slows
 * abuse rather than stopping it; put a shared limiter (e.g. Upstash) in front at scale.
 */
export function limiter(max: number, windowMs: number) {
  const hits = new Map<string, { n: number; since: number }>();
  return (key: string): boolean => {
    const now = Date.now();
    if (hits.size > 5000) for (const [k, v] of hits) if (now - v.since > windowMs) hits.delete(k);
    const h = hits.get(key);
    if (!h || now - h.since > windowMs) {
      hits.set(key, { n: 1, since: now });
      return false;
    }
    h.n++;
    return h.n > max;
  };
}

/** Reads a JSON body, refusing anything over maxBytes. Returns null when missing or invalid. */
export async function readJson<T = unknown>(req: NextRequest, maxBytes = 64_000): Promise<T | null> {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > maxBytes) return null;
  const text = await req.text().catch(() => "");
  if (!text || text.length > maxBytes) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

/**
 * Cookie-authenticated writes must come from this site. Browsers send Origin on POST/PUT/DELETE;
 * a mismatch means another site is trying to act with the visitor's cookies.
 */
export function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // same-origin fetches from older browsers, server-to-server calls
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export const cleanText = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "");

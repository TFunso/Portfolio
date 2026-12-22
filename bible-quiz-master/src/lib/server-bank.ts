import "server-only";
import { cookies } from "next/headers";
import bankJson from "@/data/questions.json";
import versesJson from "@/data/verses.json";
import { COOKIE, inFreeSample, isPaid, limitsForPlan, readToken, type Entitlement, type Plan } from "./access";
import { adminSupabase, currentUser, type SessionUser } from "./supabase/server";
import type { Question, Status } from "./types";
import type { MemoryVerse } from "./verses";

export const bank = bankJson as Question[];
export const memoryVerses = versesJson as MemoryVerse[];

/**
 * Lowest status a question needs to appear to users. Set QUIZ_MIN_STATUS=verified before
 * selling, so only human-reviewed questions are served. Default: auto_checked (development).
 */
export function minStatus(): Status {
  return process.env.QUIZ_MIN_STATUS === "verified" ? "verified" : "auto_checked";
}

const PLAN_RANK: Record<Plan, number> = { free: 0, premium: 1, church: 2 };

/** The account's purchase, if the player is signed in and has an active one. */
export async function accountEntitlement(user: SessionUser | null): Promise<Entitlement | null> {
  const db = adminSupabase();
  if (!user || !db) return null;
  const { data } = await db.from("entitlements").select("plan, expires_at").eq("user_id", user.id).maybeSingle();
  if (!data) return null;
  if (data.expires_at && new Date(data.expires_at) < new Date()) return null;
  return { plan: data.plan as Plan, expiresAt: data.expires_at ?? undefined, source: "account" };
}

/** Best of: an access-code cookie on this device, or the signed-in account's purchase. */
export async function currentEntitlement(user?: SessionUser | null): Promise<Entitlement> {
  const fromCode = readToken(cookies().get(COOKIE)?.value);
  const fromAccount = await accountEntitlement(user === undefined ? await currentUser() : user).catch(() => null);
  if (fromAccount && PLAN_RANK[fromAccount.plan] >= PLAN_RANK[fromCode.plan]) return fromAccount;
  return fromCode;
}

export function bankFor(e: Entitlement): Question[] {
  return isPaid(e) ? bank : bank.filter(inFreeSample);
}

export const limitsFor = (e: Entitlement) => limitsForPlan(e.plan);

export function bankStats() {
  const live = bank.filter((q) => q.status !== "rejected");
  return {
    total: live.length,
    verified: live.filter((q) => q.status === "verified").length,
    books: new Set(live.map((q) => q.book)).size,
    verses: memoryVerses.length,
    freeQuestions: live.filter(inFreeSample).length,
    freeVerses: memoryVerses.filter((v) => v.free).length,
  };
}

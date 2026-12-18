import "server-only";
import { cookies } from "next/headers";
import bankJson from "@/data/questions.json";
import { COOKIE, FREE_LIMITS, PREMIUM_LIMITS, inFreeSample, readToken, type Entitlement } from "./access";
import type { Question, Status } from "./types";

const bank = bankJson as Question[];

/**
 * Lowest status a question needs to appear to users. Set QUIZ_MIN_STATUS=verified before
 * selling, so only human-reviewed questions are served. Default: auto_checked (development).
 */
export function minStatus(): Status {
  return process.env.QUIZ_MIN_STATUS === "verified" ? "verified" : "auto_checked";
}

export function currentEntitlement(): Entitlement {
  return readToken(cookies().get(COOKIE)?.value);
}

export function bankFor(e: Entitlement): Question[] {
  return e.plan === "premium" ? bank : bank.filter(inFreeSample);
}

export function limitsFor(e: Entitlement) {
  return e.plan === "premium" ? PREMIUM_LIMITS : FREE_LIMITS;
}

export function bankStats() {
  const live = bank.filter((q) => q.status !== "rejected");
  return {
    total: live.length,
    verified: live.filter((q) => q.status === "verified").length,
    books: new Set(live.map((q) => q.book)).size,
  };
}

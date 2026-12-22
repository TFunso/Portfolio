/**
 * Access codes and entitlement tokens. Server-only (uses node:crypto and a secret).
 *
 * Access code: BQM-XXXXXX-YYYYYYYY. X is a random id, Y is an HMAC of the id with
 * ACCESS_CODE_SECRET, so codes can be printed in the ebook / emailed after purchase and
 * checked without a database. Limitation: without a database a code can be shared and
 * cannot be revoked one by one; add one-time redemption when accounts are added.
 *
 * Entitlement token: stored in an httpOnly cookie after a valid code is entered.
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { Question } from "./types";

export const COOKIE = "bqm_access";
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

export type Plan = "free" | "premium" | "church";
export interface Entitlement {
  plan: Plan;
  expiresAt?: string;
  source?: "code" | "account";
}

export const isPaid = (e: Pick<Entitlement, "plan">) => e.plan === "premium" || e.plan === "church";

export interface Limits {
  maxQuestions: number;
  /** Players allowed in a live competition this person hosts. */
  maxPlayers: number;
}
export const FREE_LIMITS: Limits = { maxQuestions: 10, maxPlayers: 6 };
export const PREMIUM_LIMITS: Limits = { maxQuestions: 100, maxPlayers: 12 };
export const CHURCH_LIMITS: Limits = { maxQuestions: 100, maxPlayers: 200 };
export const limitsForPlan = (plan: Plan): Limits => (plan === "church" ? CHURCH_LIMITS : plan === "premium" ? PREMIUM_LIMITS : FREE_LIMITS);
export const ACCESS_DAYS = Number(process.env.ACCESS_DAYS ?? 365);

function secret(): string {
  const s = process.env.ACCESS_CODE_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV === "production") throw new Error("ACCESS_CODE_SECRET must be set (16+ characters) in production");
  return "dev-only-secret-do-not-use-in-production";
}

function encode(buf: Buffer, length: number): string {
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[buf[i % buf.length] % ALPHABET.length];
  return out;
}

const mac = (data: string) => createHmac("sha256", secret()).update(data).digest();

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function createCode(): string {
  const id = encode(randomBytes(6), 6);
  return `BQM-${id}-${encode(mac(`code:${id}`), 8)}`;
}

/** Returns the code's id part when the code is genuine, otherwise null. */
export function codeId(input: string): string | null {
  const m = input.trim().toUpperCase().replace(/\s+/g, "").match(/^BQM-([A-Z2-9]{6})-([A-Z2-9]{8})$/);
  if (!m) return null;
  return safeEqual(encode(mac(`code:${m[1]}`), 8), m[2]) ? m[1] : null;
}

export function verifyCode(input: string): boolean {
  return codeId(input) !== null;
}

export function createToken(e: Entitlement): string {
  const body = Buffer.from(JSON.stringify(e)).toString("base64url");
  return `${body}.${mac(`token:${body}`).toString("base64url")}`;
}

export function readToken(token: string | undefined, now = new Date()): Entitlement {
  if (!token) return { plan: "free" };
  const [body, sig] = token.split(".");
  if (!body || !sig || !safeEqual(mac(`token:${body}`).toString("base64url"), sig)) return { plan: "free" };
  try {
    const e = JSON.parse(Buffer.from(body, "base64url").toString()) as Entitlement;
    if (e.expiresAt && new Date(e.expiresAt) < now) return { plan: "free" };
    return isPaid(e) ? { ...e, source: "code" } : { plan: "free" };
  } catch {
    return { plan: "free" };
  }
}

/** The free sample: a fixed quarter of the bank, chosen by question id so it never shifts. */
export function inFreeSample(q: Pick<Question, "id">): boolean {
  return parseInt(q.id.slice(-2), 16) % 4 === 0;
}

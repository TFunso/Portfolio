import { describe, expect, it } from "vitest";
import { createCode, createToken, readToken, verifyCode } from "../src/lib/access";

describe("access codes", () => {
  it("accepts codes it created, in any case and with stray spaces", () => {
    const code = createCode();
    expect(code).toMatch(/^BQM-[A-Z2-9]{6}-[A-Z2-9]{8}$/);
    expect(verifyCode(code)).toBe(true);
    expect(verifyCode(` ${code.toLowerCase()} `)).toBe(true);
  });
  it("rejects altered or made-up codes", () => {
    const code = createCode();
    const last = code.at(-1) === "A" ? "B" : "A";
    expect(verifyCode(code.slice(0, -1) + last)).toBe(false);
    expect(verifyCode("BQM-AAAAAA-AAAAAAAA")).toBe(false);
    expect(verifyCode("hello")).toBe(false);
  });
});

describe("entitlement tokens", () => {
  it("round-trip a premium plan", () => {
    const expiresAt = new Date(Date.now() + 86400_000).toISOString();
    expect(readToken(createToken({ plan: "premium", expiresAt }))).toEqual({ plan: "premium", expiresAt, source: "code" });
  });
  it("fall back to free when expired, missing or tampered with", () => {
    expect(readToken(createToken({ plan: "premium", expiresAt: "2000-01-01T00:00:00Z" }))).toEqual({ plan: "free" });
    expect(readToken(undefined)).toEqual({ plan: "free" });
    const [body, sig] = createToken({ plan: "premium" }).split(".");
    const forged = Buffer.from(JSON.stringify({ plan: "premium", expiresAt: "2999-01-01" })).toString("base64url");
    expect(readToken(`${forged}.${sig}`)).toEqual({ plan: "free" });
    expect(readToken(`${body}.x${sig}`)).toEqual({ plan: "free" });
  });
});

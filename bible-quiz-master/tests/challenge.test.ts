import { describe, expect, it } from "vitest";
import { codeId, createCode } from "../src/lib/access";
import { challengeOutcome, decodeChallenge, encodeChallenge } from "../src/lib/challenge";

describe("challenge links", () => {
  it("round-trips names with accents and emoji", () => {
    const c = { name: "Zoë 🙏", correct: 7, total: 10 };
    expect(decodeChallenge(encodeChallenge(c))).toEqual(c);
  });
  it("rejects impossible or broken scores", () => {
    expect(decodeChallenge(encodeChallenge({ name: "x", correct: 11, total: 10 }))).toBeNull();
    expect(decodeChallenge("not-base64!!")).toBeNull();
    expect(decodeChallenge(null)).toBeNull();
  });
  it("compares only like-for-like quizzes", () => {
    const c = { name: "A", correct: 6, total: 10 };
    expect(challengeOutcome(c, 7, 10)).toBe("won");
    expect(challengeOutcome(c, 6, 10)).toBe("tied");
    expect(challengeOutcome(c, 5, 10)).toBe("lost");
    expect(challengeOutcome(c, 9, 20)).toBe("different");
  });
});

describe("code ids", () => {
  it("returns the id part only for genuine codes", () => {
    const code = createCode();
    expect(codeId(code)).toBe(code.split("-")[1]);
    expect(codeId(code.toLowerCase().replace(/-/g, " - "))).toBe(code.split("-")[1]); // typed with spaces still works
    expect(codeId("BQM-AAAAAA-AAAAAAAA")).toBeNull();
  });
});

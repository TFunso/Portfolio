/** "Beat my score" links: the friend gets the same seeded quiz plus the challenger's score. */
export interface Challenge {
  name: string;
  correct: number;
  total: number;
}

const toB64Url = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64Url = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));

export function encodeChallenge(c: Challenge): string {
  return toB64Url(JSON.stringify({ n: c.name.slice(0, 24), c: c.correct, t: c.total }));
}

export function decodeChallenge(raw: string | null): Challenge | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(fromB64Url(raw)) as { n?: unknown; c?: unknown; t?: unknown };
    const correct = Number(o.c);
    const total = Number(o.t);
    if (!Number.isInteger(correct) || !Number.isInteger(total) || total < 1 || total > 100 || correct < 0 || correct > total) return null;
    const name = typeof o.n === "string" && o.n.trim() ? o.n.trim().slice(0, 24) : "A friend";
    return { name, correct, total };
  } catch {
    return null;
  }
}

export type ChallengeOutcome = "won" | "tied" | "lost" | "different";

export function challengeOutcome(c: Challenge, correct: number, total: number): ChallengeOutcome {
  if (c.total !== total) return "different";
  return correct > c.correct ? "won" : correct === c.correct ? "tied" : "lost";
}

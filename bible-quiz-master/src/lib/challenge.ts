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

/**
 * The link to send: the same settings and seed (so the same questions), the score to beat, and a
 * "share" tag so visits from challenges are counted. Tags the sharer arrived with are dropped.
 */
export function challengeLink(origin: string, query: string, c: Challenge): string {
  const p = new URLSearchParams(query);
  for (const key of [...p.keys()]) if (key === "daily" || key.startsWith("utm_") || key === "fbclid") p.delete(key);
  p.set("ch", encodeChallenge(c));
  p.set("utm_source", "share");
  p.set("utm_content", "challenge");
  return `${origin}/quiz?${p.toString()}`;
}

export const challengeText = (correct: number, total: number) => `I scored ${correct}/${total} on Bible Quiz Master. Can you beat my score?`;

export type ChallengeOutcome = "won" | "tied" | "lost" | "different";

export function challengeOutcome(c: Challenge, correct: number, total: number): ChallengeOutcome {
  if (c.total !== total) return "different";
  return correct > c.correct ? "won" : correct === c.correct ? "tied" : "lost";
}

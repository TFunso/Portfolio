import { randomBytes, randomInt } from "node:crypto";
import type { NextRequest } from "next/server";
import { makeCode, QUESTION_COUNTS, SECONDS_CHOICES, cleanName } from "@/lib/compete/logic";
import { hashToken, newToken, store } from "@/lib/compete/store";
import { groupSet } from "@/lib/games";
import { cleanText, clientIp, fail, json, limiter, readJson, sameOrigin } from "@/lib/http";
import { bankFor, currentEntitlement, limitsFor, minStatus } from "@/lib/server-bank";
import type { Difficulty } from "@/lib/types";

export const dynamic = "force-dynamic";

const limited = limiter(20, 60 * 60_000);
const DIFFS: Difficulty[] = ["easy", "medium", "hard"];

/** Host a live competition. No account needed: the host gets a secret token for their screen. */
export async function POST(req: NextRequest) {
  const s = store();
  if (!s) return fail("Live competitions need the database, which isn't set up on this site yet.", 503);
  if (!sameOrigin(req)) return fail("Bad origin.", 403);
  if (limited(clientIp(req))) return fail("Too many games created. Try again later.", 429);
  const body = await readJson<{ title?: unknown; difficulties?: unknown; testament?: unknown; count?: unknown; seconds?: unknown; teams?: unknown }>(req, 4000);
  if (!body) return fail("Invalid request.", 400);

  const entitlement = await currentEntitlement();
  const difficulties = Array.isArray(body.difficulties) ? DIFFS.filter((d) => (body.difficulties as unknown[]).includes(d)) : [];
  const count = QUESTION_COUNTS.includes(Number(body.count)) ? Number(body.count) : 10;
  const seconds = SECONDS_CHOICES.includes(Number(body.seconds)) ? Number(body.seconds) : 20;
  const teams = Array.isArray(body.teams) ? [...new Set(body.teams.map(cleanName).filter(Boolean))].slice(0, 6) : [];
  if (teams.length === 1) return fail("Add at least two teams, or none.", 400);
  const testament = body.testament === "OT" || body.testament === "NT" ? body.testament : null;
  const pool = bankFor(entitlement).filter((q) => !testament || q.testament === testament);
  const seed = randomInt(1, 2 ** 31 - 1);
  const questions = groupSet(pool, difficulties.length ? difficulties : DIFFS, count, seed, minStatus());
  if (questions.length < Math.min(count, 5)) return fail("Not enough questions for those settings. Try more difficulties or both testaments.", 400);

  if (Math.random() < 0.05) s.cleanup().catch(() => {});
  const hostToken = newToken();
  for (let attempt = 0; attempt < 5; attempt++) {
    const created = await s.createCompetition({
      code: makeCode(randomBytes(6)),
      hostTokenHash: hashToken(hostToken),
      title: cleanText(body.title, 60) || "Bible Quiz Competition",
      questionIds: questions.map((q) => q.id),
      seed,
      seconds,
      maxPlayers: limitsFor(entitlement).maxPlayers,
      teams,
    });
    if (created !== "code_taken") return json({ code: created.code, hostToken, maxPlayers: created.maxPlayers });
  }
  return fail("Could not create the game. Please try again.", 500);
}

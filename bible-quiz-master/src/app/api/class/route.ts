import { randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { makeCode } from "@/lib/compete/logic";
import { hashToken, newToken, store } from "@/lib/compete/store";
import { cleanText, clientIp, fail, json, limiter, readJson, sameOrigin } from "@/lib/http";
import { generateQuiz, settingsFromQuery } from "@/lib/quiz";
import { bankFor, currentEntitlement, limitsFor, minStatus } from "@/lib/server-bank";

export const dynamic = "force-dynamic";

const limited = limiter(20, 60 * 60_000);
const MAX_STUDENTS = 200;

/** A teacher sets a quiz; students take it from a link; the teacher sees everyone's results. Church plan. */
export async function POST(req: NextRequest) {
  const s = store();
  if (!s) return fail("Class quizzes need the database, which isn't set up on this site yet.", 503);
  if (!sameOrigin(req)) return fail("Bad origin.", 403);
  if (limited(clientIp(req))) return fail("Too many quizzes created. Try again later.", 429);
  const entitlement = await currentEntitlement();
  if (entitlement.plan !== "church") return fail("Class quizzes are part of the Church plan.", 402);
  const body = await readJson<{ title?: unknown; query?: unknown; closesInDays?: unknown }>(req, 6000);
  if (!body || typeof body.query !== "string") return fail("Invalid request.", 400);
  const settings = settingsFromQuery(new URLSearchParams(body.query));
  settings.count = Math.min(settings.count, limitsFor(entitlement).maxQuestions);
  const quiz = generateQuiz(bankFor(entitlement), settings, minStatus());
  if (!quiz.questions.length) return fail("No questions match those settings.", 400);
  const days = [1, 3, 7, 14, 30].includes(Number(body.closesInDays)) ? Number(body.closesInDays) : 7;

  if (Math.random() < 0.05) s.cleanup().catch(() => {});
  const ownerToken = newToken();
  for (let attempt = 0; attempt < 5; attempt++) {
    const created = await s.createAssignment({
      code: makeCode(randomBytes(6)),
      ownerTokenHash: hashToken(ownerToken),
      title: cleanText(body.title, 80) || "Bible quiz",
      settings: { timeLimitMinutes: settings.timeLimitMinutes },
      questionIds: quiz.questions.map((q) => q.id),
      seed: settings.seed,
      maxSubmissions: MAX_STUDENTS,
      closesAt: new Date(Date.now() + days * 86400_000).toISOString(),
    });
    if (created !== "code_taken") return json({ code: created.code, ownerToken, count: quiz.questions.length, shortfall: quiz.shortfall });
  }
  return fail("Could not create the quiz. Please try again.", 500);
}

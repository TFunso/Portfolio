import type { NextRequest } from "next/server";
import { buildQuestions, cleanName, normalizeCode, publicQuestion } from "@/lib/compete/logic";
import { hashToken, store } from "@/lib/compete/store";
import { clientIp, fail, json, limiter, readJson, sameOrigin } from "@/lib/http";
import { isCorrect } from "@/lib/quiz";
import { bank } from "@/lib/server-bank";

export const dynamic = "force-dynamic";

const byId = new Map(bank.map((q) => [q.id, q]));
// High because a whole classroom often shares one Wi-Fi address.
const limited = limiter(500, 10 * 60_000);

async function load(code: string) {
  const s = store();
  if (!s) return { error: fail("Class quizzes aren't set up on this site yet.", 503) } as const;
  const a = await s.assignment(normalizeCode(code));
  if (!a) return { error: fail("No class quiz with that code. Check the link from your teacher.", 404) } as const;
  return { s, a, questions: buildQuestions(byId, a.questionIds, a.seed) } as const;
}

/** Students: the questions (no answers). Teacher (?t=token): every submission and per-question results. */
export async function GET(req: NextRequest, { params }: { params: { code: string } }) {
  const r = await load(params.code);
  if ("error" in r) return r.error;
  const { s, a, questions } = r;
  const closed = !!a.closesAt && new Date(a.closesAt) < new Date();
  const base = { code: a.code, title: a.title, closesAt: a.closesAt, closed, timeLimitMinutes: Number(a.settings.timeLimitMinutes ?? 0), count: questions.length };
  const token = req.nextUrl.searchParams.get("t");
  if (!token) return json({ ...base, questions: closed ? [] : questions.map(publicQuestion) });
  if (hashToken(token) !== a.ownerTokenHash) return fail("This results link isn't valid.", 403);
  const subs = await s.submissions(a.id);
  return json({
    ...base,
    submissions: subs.map((x) => ({ name: x.studentName, correct: x.correct, total: x.total, submittedAt: x.submittedAt, answers: x.answers })),
    questions: questions.map((q) => ({
      id: q.id, reference: q.reference, question: q.question, answer: q.answer,
      percent: subs.length ? Math.round((subs.filter((x) => isCorrect(q, x.answers[q.id] ?? "")).length / subs.length) * 100) : null,
    })),
  });
}

/** A student hands in. Scored here, then the answers are shown so they can learn from mistakes. */
export async function POST(req: NextRequest, { params }: { params: { code: string } }) {
  if (!sameOrigin(req)) return fail("Bad origin.", 403);
  if (limited(clientIp(req))) return fail("Too many attempts. Wait a moment.", 429);
  const r = await load(params.code);
  if ("error" in r) return r.error;
  const { s, a, questions } = r;
  if (a.closesAt && new Date(a.closesAt) < new Date()) return fail("This quiz has closed.", 410);
  const body = await readJson<{ name?: unknown; answers?: unknown }>(req, 40_000);
  const name = cleanName(body?.name);
  if (!name) return fail("Type your name.", 400);
  const raw = body?.answers && typeof body.answers === "object" ? (body.answers as Record<string, unknown>) : {};
  const answers: Record<string, string> = {};
  for (const q of questions) if (typeof raw[q.id] === "string") answers[q.id] = (raw[q.id] as string).slice(0, 200);
  const results = questions.map((q) => ({ id: q.id, reference: q.reference, question: q.question, given: answers[q.id] ?? "", answer: q.answer, verseText: q.verseText, correct: isCorrect(q, answers[q.id] ?? "") }));
  const correct = results.filter((x) => x.correct).length;
  const saved = await s.submit(a, { studentName: name, answers, correct, total: questions.length });
  if (saved === "full") return fail("This quiz has reached its limit of answers.", 409);
  return json({ ok: true, correct, total: questions.length, results });
}

import type { NextRequest } from "next/server";
import { cleanText, fail, json, readJson, sameOrigin } from "@/lib/http";
import { bank } from "@/lib/server-bank";
import { requireRole } from "@/lib/staff";

export const dynamic = "force-dynamic";

const PAGE = 20;
const byId = new Map(bank.map((q) => [q.id, q]));

/**
 * Questions for reviewers. scope=pending: passed the KJV check, no decision yet (in the file or
 * on the web) for the current wording. scope=decided: decisions made on the web, newest first.
 */
export async function GET(req: NextRequest) {
  const auth = await requireRole(["reviewer", "admin"]);
  if (auth instanceof Response) return auth;
  const { db, user } = auth;
  const scope = req.nextUrl.searchParams.get("scope") === "decided" ? "decided" : "pending";
  const book = req.nextUrl.searchParams.get("book") ?? "";

  const { data: rows, error } = await db.from("question_reviews").select("question_id, content_hash, decision, note, reviewer_name, created_at").order("created_at", { ascending: false }).limit(5000);
  if (error) return fail("Could not load reviews.", 500);
  const current = rows.filter((r) => byId.get(r.question_id)?.contentHash === r.content_hash);
  const decided = new Map<string, (typeof current)[number]>();
  for (const r of current) if (!decided.has(r.question_id)) decided.set(r.question_id, r);

  const { data: profile } = await db.from("profiles").select("display_name").eq("id", user.id).maybeSingle();
  const pool = bank.filter((q) => q.status === "auto_checked" && (!book || q.book === book));
  const pending = pool.filter((q) => !decided.has(q.id));
  const shape = (q: (typeof bank)[number]) => ({
    id: q.id, reference: q.reference, book: q.book, type: q.type, difficulty: q.difficulty, category: q.category,
    question: q.question, answer: q.answer, acceptedAnswers: q.acceptedAnswers, options: q.options, verseText: q.verseText,
    review: decided.get(q.id) ?? null,
  });
  const list = scope === "pending" ? pending.slice(0, PAGE).map(shape) : [...decided.keys()].map((id) => byId.get(id)!).filter((q) => !book || q.book === book).slice(0, 100).map(shape);
  return json({
    reviewerName: profile?.display_name ?? "",
    counts: { pending: pending.length, webDecisions: decided.size, verified: bank.filter((q) => q.status === "verified").length, total: bank.filter((q) => q.status !== "rejected").length },
    books: [...new Set(bank.filter((q) => q.status === "auto_checked").map((q) => q.book))],
    questions: list,
  });
}

/** Record a decision on the question's current wording. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return fail("Bad origin.", 403);
  const auth = await requireRole(["reviewer", "admin"]);
  if (auth instanceof Response) return auth;
  const { db, user } = auth;
  const body = await readJson<{ questionId?: unknown; decision?: unknown; note?: unknown; reviewerName?: unknown }>(req, 4000);
  const q = byId.get(cleanText(body?.questionId, 20));
  const decision = body?.decision === "approved" || body?.decision === "rejected" ? body.decision : null;
  const name = cleanText(body?.reviewerName, 60);
  if (!q || !decision) return fail("Invalid decision.", 400);
  if (name.length < 2) return fail("Add your name: it's recorded with each decision.", 400);
  await db.from("profiles").update({ display_name: name }).eq("id", user.id);
  const { error } = await db.from("question_reviews").upsert(
    { question_id: q.id, content_hash: q.contentHash, decision, note: cleanText(body?.note, 300) || null, reviewer_id: user.id, reviewer_name: name, created_at: new Date().toISOString() },
    { onConflict: "question_id,content_hash,reviewer_id" },
  );
  if (error) return fail("Could not save the decision.", 500);
  return json({ ok: true });
}

import type { NextRequest } from "next/server";
import { cleanText, fail, json, readJson, sameOrigin } from "@/lib/http";
import { bank } from "@/lib/server-bank";
import { requireRole } from "@/lib/staff";
import { summarizeCompletions } from "@/lib/completions";
import { summarizeSources } from "@/lib/sources";
import { loadReport } from "@/lib/server-report";

export const dynamic = "force-dynamic";

const byId = new Map(bank.map((q) => [q.id, q]));
const brief = (id: string) => {
  const q = byId.get(id);
  return q ? { reference: q.reference, question: q.question, answer: q.answer } : null;
};

export async function GET() {
  const auth = await requireRole(["admin"]);
  if (auth instanceof Response) return auth;
  const { db } = auth;
  const now = new Date().toISOString();
  const count = async (table: string, f?: (q: any) => any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    let q = db.from(table).select("*", { count: "exact", head: true });
    if (f) q = f(q);
    const { count: n, error } = await q;
    if (error) throw new Error(`Can't read ${table}: ${error.message}`);
    return n ?? 0;
  };
  const [players, saved, paid, purchases, openReports, reviews] = await Promise.all([
    count("profiles"),
    count("progress"),
    count("entitlements", (q) => q.or(`expires_at.is.null,expires_at.gt.${now}`)),
    db.from("purchases").select("product, amount_total, currency, created_at, refunded_at").order("created_at", { ascending: false }).limit(500),
    db.from("question_reports").select("id, question_id, message, created_at").eq("resolved", false).order("created_at", { ascending: false }).limit(50),
    count("question_reviews"),
  ]);
  const { data: hardest } = await db.from("answer_stats").select("question_id, attempts, correct").gte("attempts", 15).limit(2000);
  const flagged = (hardest ?? [])
    .map((s) => ({ ...s, rate: s.correct / s.attempts }))
    .sort((a, b) => a.rate - b.rate)
    .slice(0, 15)
    .map((s) => ({ questionId: s.question_id, attempts: s.attempts, percent: Math.round(s.rate * 100), ...brief(s.question_id) }));
  // Finished-game counters (migration 0003). null means the table isn't there yet.
  const since30 = new Date(Date.now() - 29 * 86_400_000).toISOString().slice(0, 10);
  const { data: completionRows, error: completionError } = await db.from("game_completions").select("day, game, band, first_game, count").gte("day", since30).limit(5000);
  // Started / returned counters (migration 0004). If that table is missing, those numbers show as zero.
  const { data: usageRows } = await db.from("usage_counts").select("day, event, game, count").gte("day", since30).limit(5000);
  const completions = completionError ? null : summarizeCompletions(completionRows ?? [], new Date(), usageRows ?? []);
  // Which post brought players and buyers (migration 0005). null means it hasn't been run yet.
  const { data: sourceRows, error: sourceError } = await db.from("source_counts").select("day, source, content, event, count").gte("day", since30).limit(5000);
  const { data: sourcePurchases } = await db.from("purchases").select("source, source_content, amount_total, currency").not("source", "is", null).is("refunded_at", null).gte("created_at", since30).limit(500);
  const sources = sourceError ? null : summarizeSources(sourceRows ?? [], sourcePurchases ?? []);
  const { data: staff } = await db.from("profiles").select("id, display_name, role").neq("role", "player").limit(50);
  const staffWithEmail = await Promise.all(
    (staff ?? []).map(async (p) => ({ ...p, email: (await db.auth.admin.getUserById(p.id)).data.user?.email ?? "" })),
  );
  const kept = (purchases.data ?? []).filter((p) => !p.refunded_at);
  const refunds = (purchases.data?.length ?? 0) - kept.length;
  const revenue: Record<string, number> = {};
  for (const p of kept) if (p.amount_total) revenue[p.currency ?? "usd"] = (revenue[p.currency ?? "usd"] ?? 0) + p.amount_total;

  // Funnel totals, and open church inquiries (null before migration 0006).
  const growth = await loadReport(db, 30);
  const { data: inquiries, error: inquiryError } = await db.from("church_inquiries").select("id, created_at, name, email, church, city, state, message, source, handled").eq("handled", false).order("created_at", { ascending: false }).limit(50);

  return json({
    counts: { players, saved, paid, purchases: kept.length, refunds, openReports: openReports.data?.length ?? 0, webReviews: reviews },
    revenue,
    bank: { total: bank.filter((q) => q.status !== "rejected").length, verified: bank.filter((q) => q.status === "verified").length },
    reports: (openReports.data ?? []).map((r) => ({ ...r, ...brief(r.question_id) })),
    flagged,
    staff: staffWithEmail,
    completions,
    sources,
    growth: { period: growth.current, subscribers: growth.subscribers },
    inquiries: inquiryError ? null : inquiries,
  });
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return fail("Bad origin.", 403);
  const auth = await requireRole(["admin"]);
  if (auth instanceof Response) return auth;
  const { db } = auth;
  const body = await readJson<{ action?: unknown; id?: unknown; email?: unknown; role?: unknown }>(req, 2000);
  if (body?.action === "resolve" && typeof body.id === "number") {
    const { error } = await db.from("question_reports").update({ resolved: true }).eq("id", body.id);
    return error ? fail("Could not update.", 500) : json({ ok: true });
  }
  if (body?.action === "handled" && typeof body.id === "number") {
    const { error } = await db.from("church_inquiries").update({ handled: true }).eq("id", body.id);
    return error ? fail("Could not update.", 500) : json({ ok: true });
  }
  if (body?.action === "role") {
    const email = cleanText(body.email, 200);
    const role = body.role === "reviewer" || body.role === "admin" || body.role === "player" ? body.role : null;
    if (!email || !role) return fail("Email and role are required.", 400);
    const { data: id } = await db.rpc("user_id_by_email", { p_email: email });
    if (!id) return fail("No account with that email. Ask them to sign in once first.", 404);
    const { error } = await db.from("profiles").update({ role }).eq("id", id);
    return error ? fail("Could not update.", 500) : json({ ok: true });
  }
  return fail("Unknown action.", 400);
}

import "server-only";
import { subscriberCount } from "./email";
import { summarizePeriod, type ReportData } from "./report";
import type { adminSupabase } from "./supabase/server";

type Db = NonNullable<ReturnType<typeof adminSupabase>>;

/** The last `days` whole days (up to yesterday, UTC), the same span before it, and the list size now. */
export async function loadReport(db: Db, days: number) {
  const day = (back: number) => new Date(Date.now() - back * 86_400_000).toISOString().slice(0, 10);
  const since = day(days * 2);
  const rows = async <T>(q: PromiseLike<{ data: unknown; error: unknown }>) => {
    const { data, error } = await q;
    return error ? null : (data as T);
  };
  const [completions, usage, sources, signups, purchases, inquiries, subscribers] = await Promise.all([
    rows<ReportData["completions"]>(db.from("game_completions").select("day, count").gte("day", since).limit(20000)),
    rows<ReportData["usage"]>(db.from("usage_counts").select("day, event, count").gte("day", since).limit(20000)),
    rows<ReportData["sources"]>(db.from("source_counts").select("day, source, content, event, count").gte("day", since).limit(20000)),
    rows<ReportData["signups"]>(db.from("profiles").select("created_at").gte("created_at", since).limit(5000)),
    // Rows here are written only by the Stripe webhook after it confirms the payment succeeded.
    rows<ReportData["purchases"]>(db.from("purchases").select("created_at, refunded_at, source, amount_total, currency").gte("created_at", since).limit(5000)),
    rows<ReportData["inquiries"]>(db.from("church_inquiries").select("created_at").gte("created_at", since).limit(5000)),
    subscriberCount(),
  ]);
  const data: ReportData = { completions, usage, sources, signups, purchases, inquiries };
  return { current: summarizePeriod(data, day(1), days), previous: summarizePeriod(data, day(days + 1), days), subscribers };
}

export type Report = Awaited<ReturnType<typeof loadReport>>;

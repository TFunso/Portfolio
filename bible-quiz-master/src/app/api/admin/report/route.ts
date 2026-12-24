import { loadReport } from "@/lib/server-report";
import { requireRole } from "@/lib/staff";

export const dynamic = "force-dynamic";

/** Last week against the week before, as a file for the weekly report (marketing-engine: npm run weekly). */
export async function GET() {
  const auth = await requireRole(["admin"]);
  if (auth instanceof Response) return auth;
  const report = await loadReport(auth.db, 7);
  return new Response(JSON.stringify(report, null, 2), {
    headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="bqm-week-${report.current.to}.json"`, "Cache-Control": "no-store" },
  });
}

import { fail } from "@/lib/http";
import { requireRole } from "@/lib/staff";

export const dynamic = "force-dynamic";

/** Every decision from the web review queue, as a JSON file for `npm run bank:pull-reviews -- --file`. Admins only. */
export async function GET() {
  const auth = await requireRole(["admin"]);
  if (auth instanceof Response) return auth;
  const { data, error } = await auth.db
    .from("question_reviews")
    .select("question_id, content_hash, decision, note, reviewer_name, created_at")
    .order("created_at", { ascending: true });
  if (error) return fail("Could not read the review decisions.", 500);
  const day = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(data, null, 2) + "\n", {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="review-decisions-${day}.json"`,
      "Cache-Control": "no-store",
    },
  });
}

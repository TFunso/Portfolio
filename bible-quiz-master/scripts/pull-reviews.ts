/**
 * npm run bank:pull-reviews
 * Copies decisions made on the website's /review page into data/reviews.json, then rebuild with
 * "npm run bank:build" and commit, so every approval is kept in the project history.
 * Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY), e.g. in .env.local.
 * Or, with no keys: npm run bank:pull-reviews -- --file review-decisions.json
 * (the file from "Download review decisions" on the Admin page).
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { REVIEWS_FILE, compile, loadKjv, loadReviews, loadSource } from "./lib/bank";

for (const f of [".env.local", ".env"]) {
  if (!existsSync(f)) continue;
  for (const line of readFileSync(f, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

interface Row { question_id: string; content_hash: string; decision: "approved" | "rejected"; note: string | null; reviewer_name: string; created_at: string }

async function fetchRows(): Promise<Row[]> {
  const i = process.argv.indexOf("--file");
  if (i !== -1) {
    const path = process.argv[i + 1];
    if (!path) throw new Error("Give the file after --file.");
    const rows = JSON.parse(readFileSync(path, "utf8")) as Row[];
    if (!Array.isArray(rows) || rows.some((r) => typeof r?.question_id !== "string" || typeof r.content_hash !== "string" || (r.decision !== "approved" && r.decision !== "rejected") || typeof r.reviewer_name !== "string" || typeof r.created_at !== "string")) {
      throw new Error(`${path} isn't a review decisions file.`);
    }
    return rows;
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (in .env.local or the environment).");
  const db = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await db.from("question_reviews").select("question_id, content_hash, decision, note, reviewer_name, created_at").order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return data as Row[];
}

async function main() {
  const data = await fetchRows();
  const reviews = loadReviews();
  const { questions } = compile(loadSource(), loadKjv(), reviews);
  const hashes = new Map(questions.map((q) => [q.id, q.contentHash]));
  let added = 0, stale = 0;
  for (const r of data) {
    if (hashes.get(r.question_id) !== r.content_hash) { stale++; continue; } // question edited since
    const existing = reviews[r.question_id];
    const date = r.created_at.slice(0, 10);
    if (existing && existing.contentHash === r.content_hash && existing.date > date) continue;
    reviews[r.question_id] = { decision: r.decision, reviewer: r.reviewer_name, date, contentHash: r.content_hash, ...(r.note ? { note: r.note } : {}) };
    added++;
  }
  writeFileSync(REVIEWS_FILE, JSON.stringify(reviews, null, 2) + "\n");
  console.log(`Applied ${added} web decision(s) to data/reviews.json (${stale} skipped: question changed since). Now run "npm run bank:build".`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});

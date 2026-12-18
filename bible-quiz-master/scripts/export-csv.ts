/**
 * npm run bank:export-csv
 * Writes reports/questions.csv: every question with its status and KJV verse, for review in Excel or Google Sheets.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ROOT, compile, loadKjv, loadReviews, loadSource } from "./lib/bank";
import { toCsv } from "./lib/csv";

const { questions } = compile(loadSource(), loadKjv(), loadReviews());
const header = ["id", "reference", "type", "difficulty", "category", "question", "answer", "options", "status", "reviewed_by", "reviewed_at", "kjv_text"];
const rows = questions.map((q) => [
  q.id, q.reference, q.type, q.difficulty, q.category, q.question, q.acceptedAnswers.join("/"),
  q.options.filter((o) => o !== q.answer).join("; "), q.status, q.reviewedBy ?? "", q.reviewedAt ?? "", q.verseText,
]);
mkdirSync(path.join(ROOT, "reports"), { recursive: true });
const file = path.join(ROOT, "reports/questions.csv");
writeFileSync(file, toCsv([header, ...rows]));
console.log(`Exported ${rows.length} questions to reports/questions.csv`);

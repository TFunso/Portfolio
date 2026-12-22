/**
 * npm run bank:import-csv -- path/to/new-questions.csv
 * Converts a spreadsheet of new questions into a source file in content/questions/.
 * Columns (header row required): reference, type, difficulty, category, question, answer, options, evidence
 * "options" holds the wrong answers separated by semicolons. Run "npm run bank:build" afterwards:
 * anything that fails the KJV check is reported with its line number.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CONTENT_DIR } from "./lib/bank";
import { parseCsv } from "./lib/csv";

const COLS = ["reference", "type", "difficulty", "category", "question", "answer", "options", "evidence"];
const input = process.argv[2];
if (!input || !existsSync(input)) {
  console.error("Usage: npm run bank:import-csv -- path/to/file.csv");
  process.exit(1);
}
const [header, ...rows] = parseCsv(readFileSync(input, "utf8"));
const idx = COLS.map((c) => header.map((h) => h.trim().toLowerCase()).indexOf(c));
const missing = COLS.filter((_, i) => idx[i] < 0 && COLS[i] !== "options");
if (missing.length) {
  console.error(`Missing column(s): ${missing.join(", ")}`);
  process.exit(1);
}
const lines = rows.map((r) => COLS.map((_, i) => (idx[i] < 0 ? "" : (r[idx[i]] ?? "").replace(/\|/g, "/").replace(/\s+/g, " ").trim())).join(" | "));
const name = `imported-${path.basename(input, path.extname(input)).replace(/[^a-z0-9-]+/gi, "-").toLowerCase()}.txt`;
const out = path.join(CONTENT_DIR, name);
writeFileSync(out, `# Imported from ${path.basename(input)} on ${new Date().toISOString().slice(0, 10)}\n# reference | type | difficulty | category | question | answer | options | evidence\n\n${lines.join("\n")}\n`);
console.log(`Wrote ${lines.length} question(s) to content/questions/${name}. Now run: npm run bank:build`);

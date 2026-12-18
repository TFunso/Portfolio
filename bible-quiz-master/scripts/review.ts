/**
 * npm run bank:review
 * Walks through questions that passed the automatic KJV check but have no human review yet.
 * Each decision is saved to data/reviews.json straight away (with reviewer name, date and
 * a hash of the question, so editing a question later sends it back for review).
 *
 * Options: --book "Genesis"  --limit 25  --reviewer "Name"
 */
import { writeFileSync } from "node:fs";
import readline from "node:readline/promises";
import { REVIEWS_FILE, compile, loadKjv, loadReviews, loadSource, normalize } from "./lib/bank";

const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};

async function main() {
  const reviews = loadReviews();
  const { questions } = compile(loadSource(), loadKjv(), reviews);
  const book = arg("book");
  const limit = Number(arg("limit") ?? Infinity);
  const queue = questions.filter((q) => q.status === "auto_checked" && (!book || q.book === book)).slice(0, limit);
  if (!queue.length) return console.log("Nothing to review. Every question that passed the KJV check has a decision.");

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const reviewer = arg("reviewer") ?? process.env.REVIEWER ?? (await rl.question("Your name (recorded with each decision): ")).trim();
  if (!reviewer) throw new Error("A reviewer name is required.");
  console.log(`\n${queue.length} question(s) to review. Keys: a = approve, r = reject, s = skip, q = quit.\n`);

  let done = 0;
  for (const q of queue) {
    const inVerse = q.acceptedAnswers.some((a) => normalize(q.verseText).includes(normalize(a)));
    console.log("─".repeat(70));
    console.log(`${q.reference} (KJV)  [${q.type}, ${q.difficulty}, ${q.category}]`);
    console.log(`\x1b[2m${q.verseText}\x1b[0m\n`);
    console.log(`Q: ${q.question}`);
    if (q.options.length) console.log(`Options: ${q.options.join(" | ")}`);
    console.log(`Answer: \x1b[1m${q.acceptedAnswers.join(" / ")}\x1b[0m${inVerse || q.type === "tf" ? "" : "   (answer wording is not in the verse: check it)"}`);
    console.log("Check: one defensible answer? Wrong options clearly wrong? Fits the difficulty?");
    const key = (await rl.question("[a/r/s/q] > ")).trim().toLowerCase();
    if (key === "q") break;
    if (key !== "a" && key !== "r") continue;
    const note = key === "r" ? (await rl.question("Reason (optional): ")).trim() : undefined;
    reviews[q.id] = {
      decision: key === "a" ? "approved" : "rejected",
      reviewer,
      date: new Date().toISOString().slice(0, 10),
      contentHash: q.contentHash,
      ...(note ? { note } : {}),
    };
    writeFileSync(REVIEWS_FILE, JSON.stringify(reviews, null, 2) + "\n");
    done++;
  }
  rl.close();
  console.log(`\nSaved ${done} decision(s) to data/reviews.json. Run "npm run bank:build" to update the bank.`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});

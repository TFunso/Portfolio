/**
 * npm run freebie
 *
 * Builds the free PDF "50 Bible Questions Every Christian Should Know" from the question bank:
 * human-verified questions only, taken from the free sample (so no paid content is given away),
 * with an answer key and Bible references. Output: public/downloads/.
 */
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { inFreeSample } from "../src/lib/access";
import { pickFreebie } from "../src/lib/freebie";
import type { Question } from "../src/lib/types";

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "public/downloads/50-bible-questions.pdf");
const SITE = "quiz.theabidingyear.com";
const LINK = `https://${SITE}/?utm_source=email&utm_content=free-pdf`;

const all = JSON.parse(readFileSync(path.join(ROOT, "src/data/questions.json"), "utf8")) as Question[];
const picked = pickFreebie(all.filter((q) => q.status === "verified" && inFreeSample(q)));
const icon = readFileSync(path.join(ROOT, "public/icon.svg")).toString("base64");

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const LETTERS = "ABCDEFGH";

const questions = picked
  .map((q, i) => {
    const body = q.options.length
      ? `<ol type="A">${q.options.map((o) => `<li>${esc(o)}</li>`).join("")}</ol>`
      : `<div class="blank">Answer: <span></span></div>`;
    return `<div class="q"><p><b>${i + 1}.</b> ${esc(q.question)}</p>${body}</div>`;
  })
  .join("");

const answers = picked
  .map((q, i) => {
    const letter = q.options.length ? `${LETTERS[q.options.indexOf(q.answer)]}. ` : "";
    return `<li><b>${i + 1}.</b> ${letter}${esc(q.answer)} <span class="ref">${esc(q.reference)}</span></li>`;
  })
  .join("");

const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>50 Bible Questions Every Christian Should Know</title><style>
  @page { size: Letter; margin: 0.7in 0.75in 0.8in; }
  body { font-family: Georgia, "Times New Roman", serif; color: #14213D; font-size: 11pt; line-height: 1.45; margin: 0; }
  header { background: #14213D; color: #FBF7EE; border-radius: 10pt; padding: 16pt 20pt; display: flex; gap: 14pt; align-items: center; }
  header img { width: 48pt; height: 48pt; }
  header h1 { font-size: 19pt; margin: 0; line-height: 1.2; }
  header p { margin: 4pt 0 0; color: #E9D48A; font-size: 10pt; }
  h2 { font-size: 15pt; border-bottom: 3px solid #B8901F; padding-bottom: 4pt; }
  .questions { columns: 2; column-gap: 24pt; margin-top: 16pt; }
  .q { break-inside: avoid; margin-bottom: 11pt; }
  .q p { margin: 0 0 3pt; }
  .q ol { margin: 0; padding-left: 22pt; }
  .blank span { display: inline-block; width: 1.4in; border-bottom: 1px solid #14213D; }
  .key { break-before: page; }
  .key ol { columns: 2; column-gap: 24pt; list-style: none; padding: 0; }
  .key li { break-inside: avoid; margin-bottom: 3pt; font-size: 10pt; line-height: 1.35; }
  .ref { color: #6b7590; font-size: 9pt; white-space: nowrap; }
  .cta { break-inside: avoid; margin-top: 12pt; border: 2px solid #B8901F; background: #FBF4DC; border-radius: 8pt; padding: 12pt 16pt; }
  a { color: #14213D; }
  .small { font-size: 9pt; color: #6b7590; }
</style></head><body>
  <header><img alt="" src="data:image/svg+xml;base64,${icon}"><div><h1>50 Bible Questions Every Christian Should Know</h1><p>Bible Quiz Master · ${SITE}</p></div></header>
  <div class="questions">${questions}</div>
  <section class="key"><h2>Answer key</h2><p class="small">Read the verse for each answer. References are to the King James Version.</p><ol>${answers}</ol>
    <div class="cta"><b>Keep going at <a href="${LINK}">${SITE}</a></b><br>Daily Challenge, Bible Adventure, memory verses and live quiz competitions for your family or church.</div>
    <p class="small">Scripture quotations are from the King James Version (public domain in the United States). You may print this for personal, family and church use.</p>
  </section>
</body></html>`;

async function main() {
  mkdirSync(path.dirname(OUT), { recursive: true });
  // Uses Playwright's own browser, or the installed Chrome when it hasn't been downloaded.
  const browser = await chromium.launch().catch(() => chromium.launch({ channel: "chrome" }));
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load" });
    await page.pdf({
      path: OUT, preferCSSPageSize: true, printBackground: true, outline: true, tagged: true,
      displayHeaderFooter: true, headerTemplate: "<span></span>",
      footerTemplate: `<div style="width:100%;font-family:Georgia,serif;font-size:8pt;color:#6b7590;padding:0 0.75in;display:flex;justify-content:space-between;"><span>${SITE}</span><span class="pageNumber"></span></div>`,
    });
  } finally {
    await browser.close();
  }
  console.log(`${picked.length} questions -> ${path.relative(ROOT, OUT)}`);
  for (const q of picked) console.log(`${q.reference} | ${q.question} | ${q.answer}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

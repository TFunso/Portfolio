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
// Lumi, the guide from src/components/Lumi.tsx, so the PDF matches the app.
const LUMI = `<svg xmlns="http://www.w3.org/2000/svg" class="lumi" viewBox="0 0 120 130">
<g transform="translate(-42,6)" stroke="#2A1C5E" stroke-width="4" stroke-linejoin="round">
<path d="M62 4c3 13 19 18 19 34a19 19 0 0 1-38 0c0-9 5-14 9-18 0 6 2 9 5 10-2-10 0-19 5-26z" fill="#FF8A2F" />
<path d="M62 28c7 6 9 10 9 15a9 9 0 0 1-18 0c0-5 6-8 9-15z" fill="#FFE36B" stroke="none" />
</g>
<path d="M98 74c18-10 24 6 16 15-5 6-12 8-20 6" fill="none" stroke="#2A1C5E" stroke-width="11" stroke-linecap="round" />
<path d="M98 74c18-10 24 6 16 15-5 6-12 8-20 6" fill="none" stroke="#F0A92A" stroke-width="5" stroke-linecap="round" />
<g stroke="#2A1C5E" stroke-width="4" stroke-linejoin="round">
<ellipse cx="68" cy="56" rx="17" ry="7" fill="#E09A00" />
<circle cx="68" cy="47" r="5" fill="#FFC53D" />
<path d="M4 63c14-1 24 1 36-4 10-4 44-7 58 5s10 34-10 45c-14 8-36 8-50-1S22 82 14 76 4 69 4 63z" fill="#FFC53D" />
<path d="M46 111h36l8 14H38z" fill="#E09A00" />
</g>
<g fill="#2A1C5E">
<ellipse cx="52" cy="80" rx="7.5" ry="9.5" />
<ellipse cx="80" cy="80" rx="7.5" ry="9.5" />
</g>
<circle cx="55" cy="76" r="3" fill="#fff" />
<circle cx="83" cy="76" r="3" fill="#fff" />
<path d="M55 93q11 10 22 0" fill="none" stroke="#2A1C5E" stroke-width="4" stroke-linecap="round" />
<circle cx="40" cy="91" r="5" fill="#FF8A8A" />
<circle cx="92" cy="91" r="5" fill="#FF8A8A" />
</svg>`;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const LETTERS = "ABCDEFGH";

const questions = picked
  .map((q, i) => {
    const body = q.options.length
      ? `<ol>${q.options.map((o, n) => `<li><i>${LETTERS[n]}</i>${esc(o)}</li>`).join("")}</ol>`
      : `<div class="blank">Answer: <span></span></div>`;
    return `<div class="q"><p><span class="num">${i + 1}</span><span>${esc(q.question)}</span></p>${body}</div>`;
  })
  .join("");

const answers = picked
  .map((q, i) => {
    const letter = q.options.length ? `${LETTERS[q.options.indexOf(q.answer)]}. ` : "";
    return `<li><b>${i + 1}.</b> ${letter}${esc(q.answer)} <span class="ref">${esc(q.reference)}</span></li>`;
  })
  .join("");

const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>50 Bible Questions Every Christian Should Know</title>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;800&family=Nunito:wght@400;600;800&display=swap" rel="stylesheet"><style>
  @page { size: Letter; margin: 0.55in 0.55in 0.7in; }
  * { box-sizing: border-box; }
  body { font-family: Nunito, system-ui, sans-serif; color: #2A1C5E; font-size: 10.5pt; line-height: 1.4; margin: 0; }
  h1, h2, .num, .cta b, .pill { font-family: "Baloo 2", Nunito, sans-serif; }
  header { border: 2.5pt solid #2A1C5E; border-radius: 18pt; box-shadow: 0 5pt 0 #2A1C5E; background: linear-gradient(#2B9BEF, #A5E1FF); padding: 14pt 18pt; display: flex; gap: 16pt; align-items: center; }
  header .lumi { width: 78pt; height: 85pt; flex: none; }
  .pill { display: inline-block; background: #2A1C5E; color: #FFE36B; border-radius: 20pt; padding: 1pt 10pt; font-size: 8.5pt; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; }
  h1 { font-size: 23pt; font-weight: 800; color: #fff; line-height: 1.1; margin: 5pt 0 0; text-shadow: 0 2pt 0 #2A1C5E, 1.5pt 0 0 #2A1C5E, -1.5pt 0 0 #2A1C5E, 0 -1.5pt 0 #2A1C5E, 0 3.5pt 0 #2A1C5E; }
  header p { margin: 7pt 0 0; font-weight: 800; font-size: 9.5pt; }
  .questions { columns: 2; column-gap: 12pt; margin-top: 16pt; }
  .q { break-inside: avoid; margin-bottom: 7.5pt; border: 1.6pt solid #2A1C5E; border-radius: 11pt; background: #FFFAEC; box-shadow: 0 2.5pt 0 #2A1C5E; padding: 5.5pt 10pt; }
  .q p { margin: 0 0 3.5pt; font-weight: 800; display: flex; gap: 7pt; }
  .num { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 17pt; height: 17pt; border-radius: 50%; background: #FFD23F; border: 1.2pt solid #2A1C5E; font-size: 8.5pt; font-weight: 800; }
  .q ol { list-style: none; margin: 0; padding: 0; }
  .q li { display: flex; gap: 6pt; align-items: center; margin-top: 1.8pt; }
  .q li i { flex: none; font-style: normal; font-weight: 800; font-size: 7.5pt; color: #fff; width: 13pt; height: 13pt; border-radius: 4pt; display: inline-flex; align-items: center; justify-content: center; }
  .q li:nth-child(1) i { background: #3F8CFF; } .q li:nth-child(2) i { background: #E0446A; } .q li:nth-child(3) i { background: #7648E2; } .q li:nth-child(4) i { background: #C2620A; }
  .blank { font-weight: 600; } .blank span { display: inline-block; width: 1.4in; border-bottom: 1.5pt solid #2A1C5E; }
  .key { break-before: page; }
  h2 { font-size: 19pt; font-weight: 800; margin: 0; }
  .key ol { columns: 2; column-gap: 20pt; list-style: none; padding: 0; }
  .key li { break-inside: avoid; margin-bottom: 4pt; font-size: 9.5pt; line-height: 1.3; }
  .key li b { color: #6034C4; }
  .ref { color: #5b5387; font-size: 8.5pt; white-space: nowrap; }
  .cta { break-inside: avoid; margin-top: 14pt; border: 2.5pt solid #2A1C5E; background: #FFEEB8; border-radius: 15pt; box-shadow: 0 4pt 0 #2A1C5E; padding: 10pt 16pt; display: flex; gap: 14pt; align-items: center; }
  .cta .lumi { width: 58pt; height: 63pt; flex: none; }
  .cta b { font-size: 14pt; font-weight: 800; }
  a { color: #6034C4; }
  .small { font-size: 8.5pt; color: #5b5387; }
</style></head><body>
  <header>${LUMI}<div><span class="pill">Genesis to Revelation</span><h1>50 Bible Questions Every Christian Should Know</h1><p>Bible Quiz Master · ${SITE}</p></div></header>
  <div class="questions">${questions}</div>
  <section class="key"><h2>Answer key</h2><p class="small">Read the verse for each answer. References are to the King James Version.</p><ol>${answers}</ol>
    <div class="cta">${LUMI}<div><b>Play more at <a href="${LINK}">${SITE}</a></b><br>Daily Challenge, Bible Adventure, memory verses and live quiz competitions for your family or church.</div></div>
    <p class="small">Scripture quotations are from the King James Version (public domain in the United States). You may print this for personal, family and church use.</p>
  </section>
</body></html>`;

async function main() {
  mkdirSync(path.dirname(OUT), { recursive: true });
  // Uses Playwright's own browser, or the installed Chrome when it hasn't been downloaded.
  const browser = await chromium.launch().catch(() => chromium.launch({ channel: "chrome" }));
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({
      path: OUT, preferCSSPageSize: true, printBackground: true, outline: true, tagged: true,
      displayHeaderFooter: true, headerTemplate: "<span></span>",
      footerTemplate: `<div style="width:100%;font-family:Arial,sans-serif;font-size:8pt;color:#5b5387;padding:0 0.55in;display:flex;justify-content:space-between;"><span>${SITE}</span><span class="pageNumber"></span></div>`,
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

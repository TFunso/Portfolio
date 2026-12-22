/**
 * npm run pdf -- [--paper letter|a4|both] [--verified-only] [--code BQM-...] [--online] [--url https://...] [--publisher "Name"]
 *
 * --online: the edition downloaded from the website, whose buyers already have Premium on their account.
 *
 * Builds the ebook "The Ultimate Bible Quiz Collection" and a separate answer key from
 * src/data/questions.json (run "npm run bank:build" first). Output: dist/ebook/.
 *
 * Unless every question in the book is human-verified, each page is marked REVIEW COPY.
 * Use --verified-only for the edition you sell.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium, type Browser } from "playwright";
import { PDFDocument } from "pdf-lib";
import { BOOK_NAMES, DIFFICULTIES, testamentOf } from "../src/lib/catalog";
import { mulberry32, shuffle } from "../src/lib/quiz";
import type { Question } from "../src/lib/types";

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "dist/ebook");
const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const verifiedOnly = process.argv.includes("--verified-only");
const papers = (arg("paper") ?? "both") === "both" ? (["letter", "a4"] as const) : ([arg("paper")] as ("letter" | "a4")[]);
const accessCode = arg("code");
const online = process.argv.includes("--online");
const appUrl = arg("url");
const publisher = arg("publisher") ?? "Bible Quiz Master";
const year = new Date().getFullYear();

const all = JSON.parse(readFileSync(path.join(ROOT, "src/data/questions.json"), "utf8")) as Question[];
const questions = all
  .filter((q) => (verifiedOnly ? q.status === "verified" : q.status === "verified" || q.status === "auto_checked"))
  .sort((a, b) => BOOK_NAMES.indexOf(a.book) - BOOK_NAMES.indexOf(b.book) || a.chapter - b.chapter || a.verseStart - b.verseStart);
if (!questions.length) {
  console.error(verifiedOnly ? "No verified questions yet. Review questions with: npm run bank:review" : "The bank is empty. Run: npm run bank:build");
  process.exit(1);
}
const reviewCopy = questions.some((q) => q.status !== "verified");

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const LETTERS = "ABCDEFGH";
const dots = { easy: "●", medium: "●●", hard: "●●●" } as const;

// Answer options in a fixed shuffled order per question, so the answer is not always "A".
const numbered = questions.map((q, i) => {
  const options = q.type === "tf" ? ["True", "False"] : q.type === "fib" ? [] : shuffle(q.options, mulberry32(parseInt(q.id.slice(2, 10), 16)));
  return { ...q, n: i + 1, shuffled: options };
});
const books = BOOK_NAMES.filter((b) => numbered.some((q) => q.book === b));
const bookSlug = (b: string) => b.toLowerCase().replace(/[^a-z0-9]+/g, "-");

type Sections = Record<string, number>; // section id -> page number

function questionHtml(q: (typeof numbered)[number]) {
  const body =
    q.shuffled.length > 0
      ? `<ol class="opts" type="A">${q.shuffled.map((o) => `<li>${esc(o)}</li>`).join("")}</ol>`
      : `<div class="blank">Answer: <span></span></div>`;
  return `<div class="q"><div class="qn">${q.n}</div><div><p>${esc(q.question)} <span class="diff" title="${DIFFICULTIES[q.difficulty]}">${dots[q.difficulty]}</span></p>${body}</div></div>`;
}

function answerLine(q: (typeof numbered)[number]) {
  const letter = q.shuffled.length ? `${LETTERS[q.shuffled.indexOf(q.answer)]}. ` : "";
  return `<li><b>${q.n}.</b> ${letter}${esc(q.answer)} <span class="ref">${esc(q.reference)}</span></li>`;
}

function marker(id: string, withMarkers: boolean) {
  return withMarkers ? `<span class="marker">@@${id}@@</span>` : "";
}

function answerKeyHtml(withMarkers: boolean) {
  return `<section class="part answers" id="answers">${marker("answers", withMarkers)}
    <h1>Answer key</h1>
    <p class="intro">Every answer comes with the verse that supports it (King James Version). Letters refer to the options as printed.</p>
    ${books
      .map((b) => `<h3>${esc(b)}</h3><ol class="key">${numbered.filter((q) => q.book === b).map(answerLine).join("")}</ol>`)
      .join("")}
  </section>`;
}

function css(paper: "letter" | "a4") {
  return `
  @page { size: ${paper === "a4" ? "A4" : "Letter"}; margin: 0.8in 0.75in 0.85in; }
  * { box-sizing: border-box; }
  body { font-family: Georgia, "DejaVu Serif", "Times New Roman", serif; color: #14213D; font-size: 10.5pt; line-height: 1.45; margin: 0; }
  h1, h2, h3 { font-weight: bold; line-height: 1.2; }
  .marker { position: absolute; font-size: 1px; color: white; }
  .cover { height: ${paper === "a4" ? "297mm" : "11in"}; background: #14213D; color: #FBF7EE; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding: 1in; position: relative; }
  .cover .kicker { letter-spacing: .3em; text-transform: uppercase; color: #E9D48A; font-size: 11pt; }
  .cover h1 { font-size: 40pt; margin: .3in 0 .2in; }
  .cover .sub { font-size: 16pt; color: #FBF7EE; opacity: .85; }
  .cover .rule { width: 1.2in; height: 3px; background: #B8901F; margin: .35in auto; }
  .cover .count { font-size: 12pt; opacity: .75; }
  .cover .badge { position: absolute; bottom: .8in; font-size: 10pt; color: #E9D48A; letter-spacing: .15em; text-transform: uppercase; }
  .page { break-before: page; }
  .titlepage { text-align: center; padding-top: 2in; }
  .titlepage h1 { font-size: 26pt; margin-bottom: 6pt; }
  .small { font-size: 9pt; color: #44506b; }
  .notice { border: 2px solid #B8901F; background: #FBF4DC; padding: 10pt 14pt; margin: 18pt 0; font-size: 9.5pt; }
  .toc h1, .howto h1, .part h1 { font-size: 22pt; border-bottom: 3px solid #14213D; padding-bottom: 6pt; margin-top: 0; }
  .toc h2 { font-size: 12pt; margin: 16pt 0 4pt; color: #B8901F; text-transform: uppercase; letter-spacing: .1em; }
  .toc ul { list-style: none; padding: 0; margin: 0; columns: 2; column-gap: 28pt; }
  .toc li { display: flex; gap: 4pt; padding: 1.5pt 0; break-inside: avoid; }
  .toc li a { color: inherit; text-decoration: none; }
  .toc li .fill { flex: 1; border-bottom: 1px dotted #99a; transform: translateY(-4pt); }
  .howto li { margin-bottom: 6pt; }
  .divider { text-align: center; padding-top: 3in; }
  .divider h1 { border: 0; font-size: 34pt; }
  .divider p { color: #B8901F; letter-spacing: .2em; text-transform: uppercase; }
  .book { margin-top: 22pt; }
  .book h2 { break-after: avoid; }
  .page > .book:first-child { margin-top: 0; }
  .book h2 { font-size: 20pt; margin: 0 0 2pt; }
  .book .meta { color: #B8901F; font-size: 9pt; text-transform: uppercase; letter-spacing: .12em; margin-bottom: 12pt; border-bottom: 1px solid #d8d2c0; padding-bottom: 6pt; }
  .q { display: grid; grid-template-columns: 26pt 1fr; gap: 6pt; margin-bottom: 10pt; break-inside: avoid; }
  .q p { margin: 0 0 3pt; }
  .qn { font-weight: bold; color: #B8901F; text-align: right; }
  .diff { color: #B8901F; font-size: 7pt; letter-spacing: 1px; white-space: nowrap; }
  .opts { margin: 0; padding-left: 18pt; display: grid; grid-template-columns: 1fr 1fr; column-gap: 14pt; font-size: 10pt; }
  .blank { font-size: 10pt; display: flex; gap: 6pt; }
  .blank span { flex: 0 0 2.6in; border-bottom: 1px solid #14213D; }
  .answers h3 { font-size: 12pt; margin: 14pt 0 4pt; color: #B8901F; break-after: avoid; }
  .answers .intro { margin-bottom: 8pt; }
  .key { list-style: none; padding: 0; margin: 0; columns: 2; column-gap: 24pt; font-size: 9pt; }
  .key li { break-inside: avoid; padding: 1pt 0; }
  .key .ref { color: #6b7590; white-space: nowrap; }
  .final { text-align: center; padding-top: 1.6in; }
  .final .code { display: inline-block; font-family: "DejaVu Sans Mono", monospace; font-size: 18pt; letter-spacing: 2pt; border: 2px dashed #B8901F; padding: 10pt 18pt; margin: 14pt 0; }
  `;
}

function ebookHtml(paper: "letter" | "a4", pages: Sections | null) {
  const withMarkers = pages === null;
  const pg = (id: string) => (pages?.[id] ? String(pages[id]) : "00");
  const tocList = (t: "OT" | "NT") =>
    `<ul>${books.filter((b) => testamentOf(b) === t).map((b) => `<li><a href="#${bookSlug(b)}">${esc(b)}</a><span class="fill"></span><span>${pg(bookSlug(b))}</span></li>`).join("")}</ul>`;
  const hasOT = books.some((b) => testamentOf(b) === "OT");
  const hasNT = books.some((b) => testamentOf(b) === "NT");

  const bookSection = (b: string) => {
    const qs = numbered.filter((q) => q.book === b);
    return `<section class="book" id="${bookSlug(b)}">${marker(bookSlug(b), withMarkers)}<h2>${esc(b)}</h2><div class="meta">${qs.length} question${qs.length === 1 ? "" : "s"} · ${testamentOf(b) === "OT" ? "Old" : "New"} Testament</div>${qs.map(questionHtml).join("")}</section>`;
  };

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>The Ultimate Bible Quiz Collection</title><style>${css(paper)}</style></head><body>
  <section class="titlepage">
    <h1>The Ultimate Bible Quiz Collection</h1>
    <p>Questions and Answers from Genesis to Revelation</p>
    <p class="small" style="margin-top:1.2in">Published by ${esc(publisher)} · First edition ${year}<br>© ${year} ${esc(publisher)}. All rights reserved. Questions, answers and arrangement may not be reproduced for sale without permission.</p>
    <p class="small">Scripture quotations and references are from the King James Version of the Bible, which is in the public domain in the United States.</p>
    ${reviewCopy ? `<div class="notice"><b>Review copy.</b> Every question here has passed an automatic check against the King James text: the cited verse exists and contains the wording the answer relies on. ${numbered.filter((q) => q.status !== "verified").length} of ${numbered.length} questions are still waiting for human review. Do not sell or distribute this edition.</div>` : ""}
  </section>

  <section class="page toc">
    <h1>Contents</h1>
    <ul style="columns:1"><li><a href="#howto">How to use this book</a><span class="fill"></span><span>${pg("howto")}</span></li></ul>
    ${hasOT ? `<h2>Part 1 · Old Testament</h2>${tocList("OT")}` : ""}
    ${hasNT ? `<h2>Part 2 · New Testament</h2>${tocList("NT")}` : ""}
    <h2>Back of the book</h2>
    <ul style="columns:1"><li><a href="#answers">Answer key</a><span class="fill"></span><span>${pg("answers")}</span></li></ul>
  </section>

  <section class="page howto" id="howto">${marker("howto", withMarkers)}
    <h1>How to use this book</h1>
    <p>The questions follow the order of the Bible, book by book. Every question is numbered, and the answer key at the back gives the answer and the verse that supports it, so you can always open your Bible and check.</p>
    <p><b>Difficulty.</b> <span class="diff">●</span> easy, good for children and new readers · <span class="diff">●●</span> intermediate · <span class="diff">●●●</span> advanced, for experienced quizzers and competitions.</p>
    <ul>
      <li><b>Personal study:</b> read a book of the Bible, then answer its questions. Mark the ones you miss and read those verses again.</li>
      <li><b>Families and Sunday school:</b> take turns reading questions aloud. Start with <span class="diff">●</span> questions for younger children.</li>
      <li><b>Bible quiz competitions:</b> a simple format is four rounds of ten questions: one round of <span class="diff">●</span>, two of <span class="diff">●●</span>, and a final round of <span class="diff">●●●</span>. Keep a few unused <span class="diff">●●●</span> questions as tie-breakers.</li>
      <li><b>Fill in the blank</b> questions quote the King James Version; accept the KJV word.</li>
    </ul>
    <p>${appUrl || accessCode ? "This book comes with the Bible Quiz Master app. See the last page for your access details." : "Take these quizzes on your phone or laptop with the Bible Quiz Master app."}</p>
  </section>

  ${hasOT ? `<section class="page divider"><p>Part 1</p><h1>Old Testament</h1></section><div class="page">${books.filter((b) => testamentOf(b) === "OT").map(bookSection).join("")}</div>` : ""}
  ${hasNT ? `<section class="page divider"><p>Part 2</p><h1>New Testament</h1></section><div class="page">${books.filter((b) => testamentOf(b) === "NT").map(bookSection).join("")}</div>` : ""}

  <div class="page">${answerKeyHtml(withMarkers)}</div>

  <section class="page final">
    <h1>Keep quizzing on your phone</h1>
    <p>Generate new quizzes from the full question bank, take them timed or untimed, and read the verse behind every answer.</p>
    ${appUrl ? `<p><b>${esc(appUrl)}</b></p>` : ""}
    ${accessCode ? `<p>Your access code:</p><div class="code">${esc(accessCode)}</div><p class="small">Enter it on the Unlock page. Please do not share it.</p>` : online
      ? `<p class="small">Your Premium year is already on your account: sign in with the email you bought with.</p>`
      : `<p class="small">Your personal access code was sent with your purchase receipt.</p>`}
  </section>
  </body></html>`;
}

function coverHtml(paper: "letter" | "a4") {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css(paper)} @page { margin: 0; }</style></head><body>
  <section class="cover">
    <div class="kicker">Bible Quiz Master</div>
    <h1>The Ultimate<br>Bible Quiz Collection</h1>
    <div class="sub">Questions and Answers from Genesis to Revelation</div>
    <div class="rule"></div>
    <div class="count">${numbered.length} questions · ${books.length} books · answer key with Scripture references</div>
    ${reviewCopy ? `<div class="badge">Review copy · not for sale</div>` : ""}
  </section>
  </body></html>`;
}

function answerKeyOnlyHtml(paper: "letter" | "a4") {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Answer key</title><style>${css(paper)}</style></head><body>
  ${answerKeyHtml(false).replace("<h1>Answer key</h1>", "<h1>The Ultimate Bible Quiz Collection: Answer key</h1>")}
  ${reviewCopy ? `<div class="notice">Review copy: ${numbered.filter((q) => q.status !== "verified").length} answers are awaiting human review.</div>` : ""}
  </body></html>`;
}

const footer = (label: string) =>
  `<div style="width:100%;font-family:Georgia,serif;font-size:8pt;color:#6b7590;padding:0 0.75in;display:flex;justify-content:space-between;">
    <span>${esc(label)}${reviewCopy ? " · REVIEW COPY" : ""}</span><span class="pageNumber"></span></div>`;

async function render(browser: Browser, html: string, file: string, label: string | null) {
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: "load" });
  const pdf = await page.pdf({
    preferCSSPageSize: true,
    printBackground: true,
    displayHeaderFooter: label !== null,
    headerTemplate: "<span></span>",
    footerTemplate: label ? footer(label) : "<span></span>",
    outline: true,
    tagged: true,
  });
  await page.close();
  if (file) writeFileSync(file, pdf);
  return pdf;
}

/** Finds the page each @@marker@@ lands on, so the contents page can show real page numbers. */
async function findMarkers(pdf: Buffer): Promise<Sections> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(pdf), useSystemFonts: true }).promise;
  const found: Sections = {};
  for (let p = 1; p <= doc.numPages; p++) {
    const text = (await (await doc.getPage(p)).getTextContent()).items.map((i) => ("str" in i ? i.str : "")).join("");
    for (const m of text.matchAll(/@@([a-z0-9-]+)@@/g)) found[m[1]] ??= p;
  }
  return found;
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const paper of papers) {
      const suffix = paper === "a4" ? "a4" : "letter";
      const draft = await render(browser, ebookHtml(paper, null), "", "The Ultimate Bible Quiz Collection");
      const pages = await findMarkers(draft);
      const missing = ["howto", "answers", ...books.map(bookSlug)].filter((id) => !pages[id]);
      if (missing.length) throw new Error(`Could not locate sections for the contents page: ${missing.join(", ")}`);
      const ebook = path.join(OUT, `ultimate-bible-quiz-collection-${suffix}.pdf`);
      // The cover is rendered on its own (full bleed, no footer) and joined to the body,
      // so the body's printed page numbers start at 1 on the title page.
      const body = await render(browser, ebookHtml(paper, pages), "", "The Ultimate Bible Quiz Collection");
      const cover = await render(browser, coverHtml(paper), "", null);
      const merged = await PDFDocument.create();
      for (const src of [cover, body]) {
        const doc = await PDFDocument.load(src);
        for (const pg of await merged.copyPages(doc, doc.getPageIndices())) merged.addPage(pg);
      }
      merged.setTitle("The Ultimate Bible Quiz Collection");
      merged.setAuthor(publisher);
      writeFileSync(ebook, await merged.save());
      const key = path.join(OUT, `answer-key-${suffix}.pdf`);
      await render(browser, answerKeyOnlyHtml(paper), key, "Answer key");
      console.log(`${paper}: ${path.relative(ROOT, ebook)}, ${path.relative(ROOT, key)}`);
    }
  } finally {
    await browser.close();
  }
  console.log(`${numbered.length} questions in ${books.length} books${reviewCopy ? " (REVIEW COPY: not every question is human-verified yet)" : ""}.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

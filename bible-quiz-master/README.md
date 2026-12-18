# Bible Quiz Master

**Learn the Bible. Test your knowledge.** One checked Bible question bank powers three products:

1. **The Ultimate Bible Quiz Collection**: a PDF ebook (US Letter and A4) with a separate answer key.
2. **Bible Quiz app**: a mobile-first web app (installable on phones) with timed or untimed quizzes, instant feedback, the verse behind every answer, and a results review.
3. **Quiz generator**: pick books, topics, difficulty, question type, audience and length, then take the quiz on screen, share the link, or print it with a separate answer sheet.

The PDF and the app read the same file, so a question is written once and appears everywhere.

## Status

| | |
|---|---|
| Questions | 314, covering all 66 books, all passing the automatic KJV check |
| Human-verified | 0. Run `npm run bank:review` before selling (see below) |
| Working now | Quiz generator, quiz app, daily quiz, print view, PDF ebook + answer key, access codes for the bundle, offline support, review tool, CSV import/export, tests, CI |
| Not built yet | Accounts and dashboards, Stripe checkout, church competition mode, admin web dashboard. See [docs/ROADMAP.md](docs/ROADMAP.md) |

## Quick start

```bash
cd bible-quiz-master
npm install
npm run bank:build      # compile + check the question bank
npm run dev             # http://localhost:3000
```

Other commands:

| Command | What it does |
|---|---|
| `npm run bank:build` | Compiles `content/questions/*.txt`, checks every question against the KJV, writes `src/data/questions.json` and `reports/verification-report.md`. Fails if any question fails the check. |
| `npm run bank:review` | Walks you through unreviewed questions, one by one, with the verse on screen. Approve or reject; decisions are saved to `data/reviews.json`. Options: `--book Genesis --limit 25 --reviewer "Your Name"` |
| `npm run bank:export-csv` | Writes `reports/questions.csv` (open in Excel / Google Sheets). |
| `npm run bank:import-csv -- file.csv` | Turns a spreadsheet of new questions into a source file. Then run `bank:build`. |
| `npm run pdf` | Builds the ebook and answer key in `dist/ebook/`. Options below. |
| `npm run codes -- 50` | Creates 50 access codes in `codes/` (git-ignored). Needs `ACCESS_CODE_SECRET`. |
| `npm test` / `npm run typecheck` | Unit tests / type check. |

## How questions are checked

Accuracy is the product, so no question reaches a user on trust.

1. **Written with a source.** Every question cites a verse and includes an *evidence phrase*: the exact KJV wording the answer relies on. See [content/README.md](content/README.md).
2. **Checked automatically** (`bank:build`). The reference must exist in the KJV (`data/kjv.json`, all 31,102 verses) and the evidence phrase must appear in it. Unknown categories, duplicate questions, options that repeat the answer and malformed lines are rejected too. CI runs this on every push.
3. **Reviewed by a person** (`bank:review`). The automatic check cannot tell whether a question is well worded or has only one defensible answer. A reviewer can. Each decision records the reviewer, the date and a fingerprint of the question; **editing a question after approval sends it back for review**.

Statuses: `draft` (failed the check; never shown) → `auto_checked` → `verified` (or `rejected`).

## Selling it

1. **Review.** `npm run bank:review` until the questions you want to sell are verified.
2. **Serve only verified questions.** Set `QUIZ_MIN_STATUS=verified` on the live site.
3. **Build the ebook:** `npm run pdf -- --verified-only --url https://your-domain --publisher "Your Name or Ministry"`.
   Without `--verified-only`, every page says REVIEW COPY. `--paper letter|a4|both`. `--code BQM-...` prints one access code on the last page (for print runs); otherwise the last page says the code comes with the receipt.
4. **Access codes for the bundle.** Set a long random `ACCESS_CODE_SECRET` on the site, run `npm run codes -- 200` with the *same* secret, and give each buyer one code (e.g. Gumroad, Payhip or Shopify digital-product license keys, or your receipt email). Buyers enter it on `/unlock` to get the full bank and 100-question quizzes on that device for `ACCESS_DAYS` (default 365).

Free visitors get a fixed sample (about a quarter of the bank) and quizzes of up to 10 questions.

**Known limit of codes without a database:** a code can be shared, and a single code cannot be revoked (only all of them, by changing the secret). One-time redemption comes with accounts (roadmap stage 3).

## Deploying (Vercel)

1. Import the repository in Vercel and set **Root Directory** to `bible-quiz-master`.
2. Environment variables (see `.env.example`): `ACCESS_CODE_SECRET`, `ACCESS_DAYS`, `QUIZ_MIN_STATUS`.
3. Deploy. `npm run build` checks the bank before building, so a broken question cannot reach production.

## Project layout

```
content/questions/*.txt   question source (one question per line)
data/kjv.json             King James Version text (public domain)
data/reviews.json         human review decisions
scripts/                  bank build, review, CSV, PDF and code tools
src/app/                  Next.js pages and API routes
src/lib/                  quiz engine, answer checking, access codes, catalog
src/data/questions.json   compiled bank (generated; never edit by hand)
reports/                  verification report (generated)
tests/                    unit tests
```

## Bible text and licensing

Questions quote and cite the **King James Version**, which is public domain in the United States. In the United Kingdom the KJV is under perpetual Crown copyright; if you sell there, check the Crown's terms. Do not add text from modern translations (NIV, ESV, NKJV and others) without a license from the publisher.

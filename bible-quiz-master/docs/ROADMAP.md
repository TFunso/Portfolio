# Roadmap

Status of the Bible Quiz Master master prompt, stage by stage. The first release follows the recommendation to start small: a checked bank, a working generator, a PDF, and free vs paid access.

## Stage 1: Functional foundation (done)

- [x] Application structure (Next.js 14, TypeScript, Tailwind, mobile-first, installable PWA with offline fallback)
- [x] Question schema: reference, book, chapter, verses, testament, type, difficulty, category, age groups, answer, accepted answers, options, evidence, KJV text, status, reviewer, review date, content fingerprint
- [x] Verification workflow: automatic KJV check → human review → verified; edits after approval send a question back for review
- [x] Question bank: 262 questions from 48 books, 16 categories, 5 formats, 3 difficulty levels
- [x] Quiz generator: books, testament, topics, difficulty, format, audience, length (5 to 100), time limit, feedback timing, seeded randomization; reports shortfalls instead of inventing questions
- [x] Quiz experience: progress, timer, immediate or end-of-quiz feedback, verse after each answer, score, breakdown by topic, review of every answer, retake, new questions with the same choices, shareable link, keyboard and screen-reader labels
- [x] Daily quiz (same 10 questions for everyone each day)
- [x] Import/export: CSV in and out, so questions can be written in Excel or Google Sheets

## Stage 2: Digital publishing (done for the flagship book)

- [x] PDF ebook "The Ultimate Bible Quiz Collection": cover, title and copyright page, contents with real page numbers, how-to-use page, Old and New Testament parts, answer key with references, app access page
- [x] US Letter and A4; separate answer-key PDF; REVIEW COPY marking until every question is verified
- [x] Printable quizzes from the generator with a separate answer sheet
- [ ] Topic workbooks (Women of the Bible, Life of Jesus, ...) and competition packs: same generator with filters; add `--category` / `--difficulty` options to `scripts/build-pdf.ts`
- [ ] Children's edition with larger type

## Stage 3: Learning features (next)

Needs a database and accounts. Recommended: Supabase (Postgres, Auth, Row Level Security; free tier).
- [ ] Accounts with roles: guest, free, premium, teacher, church organizer, admin
- [ ] One-time redemption of access codes (fixes code sharing)
- [ ] Saved quizzes and results, progress by book and topic, weak-area practice
- [ ] Flashcards, verse memorization, saved questions

## Stage 4: Church competition mode

- [ ] Host creates a competition and gets a join code; players answer on their phones
- [ ] Server-controlled question order and timing, answers hidden until revealed
- [ ] Individual and team scoring, rounds (timed, rapid-fire, elimination, tie-breakers), projector view, leaderboard, export results
- Needs realtime messaging (Supabase Realtime or similar).

## Stage 5: Commercial

- [x] Access codes for the ebook + app bundle (signed codes, httpOnly cookie, server-side checks)
- [ ] Stripe Checkout with webhooks (unlock only after a verified webhook, never from the browser)
- [ ] Store pages for the ebook range, pricing page
- Simplest start: sell the PDF on Gumroad, Payhip or Shopify and deliver an access code from `npm run codes` with each sale.

## Stage 6: Production readiness

- [x] Unit tests (bank checks, generator, answer checking, codes), CI on every push, security headers
- [ ] Admin web dashboard for questions (today: text files + review tool)
- [ ] Rate limiting with a shared store, error monitoring, privacy policy and terms pages

## Content

- [ ] Grow to 500 verified questions (first paid release), then 3,000
- [ ] Cover the 18 books with no questions yet (see `reports/verification-report.md`)
- [ ] More `hard` questions for competitions

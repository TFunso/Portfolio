# Roadmap

Status of the Bible Quiz Master master prompt, stage by stage. The first release follows the recommendation to start small: a checked bank, a working generator, a PDF, and free vs paid access.

## Stage 1: Functional foundation (done)

- [x] Application structure (Next.js 14, TypeScript, Tailwind, mobile-first, installable PWA with offline fallback)
- [x] Question schema: reference, book, chapter, verses, testament, type, difficulty, category, age groups, answer, accepted answers, options, evidence, KJV text, status, reviewer, review date, content fingerprint
- [x] Verification workflow: automatic KJV check → human review → verified; edits after approval send a question back for review
- [x] Question bank: 519 questions covering all 66 books, 16 categories, 5 formats, 3 difficulty levels (106 advanced)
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

## Stage 3: Learning and games (done)

- [x] Theme: purple and gold palette, dark mode, large text, reduced motion, optional sounds
- [x] Player profile: audience (children, teens, adults, mixed) separate from knowledge level (5 levels)
- [x] Progress on the device: XP and levels, streaks with a weekly free pass, 25 badges, topic strengths, history, personal bests, printable certificates
- [x] Adaptive suggestion after each quiz (under 50% step down, 50–69 stay, 70–84 mix in harder, 85+ level up)
- [x] Bible Adventure (8 levels, 80% to pass, stars), Jacob's Ladder (15 rungs, 4 lifelines), Speed Challenge, Smart Practice, Family Bible Night, challenge-a-friend links
- [x] Verse Master: 105 KJV memory verses, fill the gap, put in order, match the reference
- [ ] Flashcards and saved questions
- [ ] Reading plans tied to Adventure levels

## Stage 4: Accounts and church tools (done; switches on with Supabase)

- [x] Email sign-in links and codes (no passwords), progress synced and merged across devices, account deletion
- [x] One-time ebook codes: linked to one account, limited devices without one, can be revoked
- [x] Roles: player, reviewer, admin. Admin dashboard (totals, problem reports, most-missed questions, team roles). Web review queue
- [x] Live competitions: join code, phones as buzzers, projector view, server-timed questions, answers hidden until reveal, speed scoring, teams, removing players, player caps by plan
- [x] Class quizzes: one link for students, scored on the server, results table, CSV, question-by-question percentages
- [ ] Competition rounds (rapid-fire, elimination, tie-breakers) and exporting competition results
- [ ] Realtime updates instead of polling (Supabase Realtime) for very large events

## Stage 5: Commercial

- [x] Access codes for the ebook + app bundle
- [x] Pricing page with live prices from Stripe; Stripe Checkout; signed webhook grants access; replay-safe; price check
- [x] Ebook download for buyers (private storage, 5-minute links)
- [x] Privacy and terms pages
- [ ] Your refund policy (add it to the Terms page)
- [ ] Topic workbooks and a children's edition as separate products

## Stage 6: Production readiness

- [x] Unit tests, CI, security headers; row level security with no public access; same-origin checks on writes; rate limits
- [x] End-to-end tests run locally against Supabase's own auth server, PostgREST and stripe-mock
- [ ] Shared rate limiting (e.g. Upstash) and error monitoring (e.g. Sentry)

## Content

- [x] Grow the bank past 500 questions
- [ ] Human-review 500 questions (first paid release), then grow to 3,000
- [x] Cover all 66 books
- [ ] More `hard` questions for competitions (106 so far)

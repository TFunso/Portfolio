# Email list and welcome emails (Brevo)

The website only collects the address and asks Brevo to send a confirmation email. Brevo holds
the list, sends the welcome emails, handles unsubscribes and reports opens and clicks. Creating a
Bible Quiz Master account never adds anyone.

Brevo has a free plan with automation and a daily sending limit (about 300 emails a day when this
was written; check their pricing page). Free-plan emails carry a "Sent with Brevo" mark.

## One-time setup (about 30 minutes)

1. Create a Brevo account.
2. **Sender and domain:** add your sender address and authenticate `theabidingyear.com`
   (Brevo shows the DNS records to add). Without this, mail is likely to land in spam.
3. **Postal address:** fill in your mailing address in Brevo. US law requires it on these emails.
4. **List:** create a list called `Free PDF`. Its number is `BREVO_LIST_ID`.
5. **Confirmation template:** create the email below as a template whose button links to
   `{{ params.DOIurl }}`. Its number is `BREVO_DOI_TEMPLATE_ID`. If Brevo refuses it for
   confirmation use, add the tag `optin` to the template.
6. **API key:** create one and put it in Vercel as `BREVO_API_KEY`, with the two numbers above.
   Never put it in a file in the project. Redeploy.
7. **Automation:** "contact added to list `Free PDF`" → email 1 at once, email 2 after 2 days,
   email 3 after 4 more days, email 4 after 5 more days.
8. Test with your own address: form → confirmation → email 1 → PDF opens → unsubscribe works.

Every email below needs Brevo's unsubscribe link in its footer (`{{ unsubscribe }}`).

---

## Confirmation email

**Subject:** Please confirm: your 50 Bible questions

Hello,

You asked for "50 Bible Questions Every Christian Should Know". Click the button and we'll send it.

[Yes, send me the PDF] → `{{ params.DOIurl }}`

If you didn't ask for this, ignore this email and you won't hear from us.

---

## Email 1 (at once)

**Subject:** Your 50 Bible questions

Hello,

Here is your PDF:
https://quiz.theabidingyear.com/downloads/50-bible-questions.pdf

The answer key at the back gives the verse for every answer, so you can look each one up. It
works well at the dinner table or in Sunday school: read a question aloud, let everyone answer,
then read the verse together.

Want to try one online? Today's Daily Challenge is 10 questions and free:
https://quiz.theabidingyear.com/daily?utm_source=email&utm_content=welcome-1

---

## Email 2 (day 2)

**Subject:** Walk through the Bible, one level at a time

Hello,

Bible Adventure takes you through eight levels, from Creation to Revelation. Score 80% to open
the next one. The first levels are free and you don't need an account.

It's a good way to find out which parts of the story you know well and which you have only heard
about.

Start the journey:
https://quiz.theabidingyear.com/adventure?utm_source=email&utm_content=welcome-2

---

## Email 3 (day 6)

**Subject:** Five minutes a day with memory verses

Hello,

Two small habits help Scripture stick:

- **Verse Master:** fill the gap, put a verse back in order, or name the reference.
  https://quiz.theabidingyear.com/verses?utm_source=email&utm_content=welcome-3
- **Daily Challenge:** ten questions, the same for everyone each day, with a streak to keep.
  https://quiz.theabidingyear.com/daily?utm_source=email&utm_content=welcome-3

---

## Email 4 (day 11)

**Subject:** For families who want more, and for church quiz night

Hello,

Everything so far is free. If you'd like more:

- **Premium** opens every question and level, longer quizzes and printable quizzes with answer keys.
  One payment for a year; nothing renews by itself.
- **Church** adds live competitions for larger groups with teams, and class quizzes with a
  results sheet. One screen shows the questions and everyone answers on a phone.

Plans: https://quiz.theabidingyear.com/pricing?utm_source=email&utm_content=welcome-4
Churches and schools: https://quiz.theabidingyear.com/churches?utm_source=email&utm_content=welcome-4

Thank you for learning with us.

import type { Metadata } from "next";
import { CONTACT_EMAIL } from "@/lib/contact";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <article className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-3xl font-bold">Privacy</h1>
      <p className="muted">Plain-language summary of what Bible Quiz Master keeps, and why. Last updated December 2026.</p>

      <h2 className="text-xl font-bold">Without an account</h2>
      <p>Your progress, streak, badges and settings are stored in your browser on this device. We don&apos;t receive them. If you unlock Premium with a code, a cookie on this device remembers it.</p>
      <p>To find questions that may be wrong, the site counts how often each question is answered correctly. Only the question and right or wrong are sent: no name, no account and no device id. If you report a problem with a question, we keep what you write.</p>

      <h2 className="text-xl font-bold">With an account</h2>
      <p>We keep your email address (to sign you in), your progress (so it works on every device), and any purchases or codes linked to you. Team members who review questions also have their name saved with each decision.</p>
      <p>You can delete your account at any time from the Account page. That erases your saved progress. Purchase records stay for accounting but are no longer linked to you.</p>

      <h2 className="text-xl font-bold">Emails you ask for</h2>
      <p>If you enter your email to get our free PDF, we send it to Brevo, our email service. You are added to the list only after you click the confirmation link. Every email has an unsubscribe link. Brevo records whether emails are opened and links are clicked. Creating an account never subscribes you.</p>

      <h2 className="text-xl font-bold">Church and school inquiries</h2>
      <p>If you send us an inquiry about your church or school, we keep what you wrote, including your name and email, so we can reply. Ask us and we&apos;ll delete it.</p>

      <h2 className="text-xl font-bold">Competitions and class quizzes</h2>
      <p>Players type a name to join. Names and answers in live competitions are deleted about a week after the game. Class quiz results are deleted 90 days after the quiz is created. Use first names or nicknames.</p>

      <h2 className="text-xl font-bold">Weekly Leaderboard</h2>
      <p>If you join, we keep your nickname and your daily scores, and everyone can see your nickname and points. A secret saved in your browser lets you keep playing under that name. If you are signed in when you join, the name is linked to your account. Don&apos;t use your full name. You can remove your name and scores with the button on the leaderboard page, and we can remove any nickname.</p>

      <h2 className="text-xl font-bold">Children</h2>
      <p>Children can play without an account. If they join the Weekly Leaderboard or type a name into a competition or class quiz, we receive that name and their scores, so they should use a nickname. Accounts are for people aged 13 and over. A parent or teacher can create one and supervise. If you believe a child under 13 has made an account, contact us and we&apos;ll delete it.</p>

      <h2 className="text-xl font-bold">Payments</h2>
      <p>Payments are handled by Stripe. Your card details go to Stripe, never to us. We receive the email used, what was bought and the amount.</p>

      <h2 className="text-xl font-bold">Who else processes data</h2>
      <p>Vercel hosts the website (and keeps standard server logs, such as IP addresses, for security). Supabase hosts the database and sends sign-in emails. Stripe processes payments. Brevo sends the emails you ask for. There are no ads, no advertising trackers and no analytics cookies. We use Vercel Web Analytics to count page visits and see which pages and websites people arrive from; we also keep an anonymous daily count of finished games in our own database (the kind of game, a score range such as 60-79% and whether it was a first game), plus daily counts of games started and of players who came back within a week. Never your name, email, device or answers. To count a return once, this browser remembers the day of your first game. It uses no cookies and doesn&apos;t identify you.</p>
      <p>If you open the site from one of our tagged links (for example in a YouTube or Instagram post), this browser remembers for 30 days which site and post it was. We count visits, games, views of the Plans page, sign-ups, email requests, inquiries and checkouts for each post, without names or device ids. The site and post are also saved on an account created in that time, and with an inquiry you send. Visits without a tagged link are counted the same way, together, as “direct”. If you buy something in that time, the site and post are saved with your purchase record and with the payment at Stripe.</p>

      <h2 className="text-xl font-bold">Contact</h2>
      <p>{CONTACT_EMAIL ? <>Questions or requests: <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</> : "Use the contact details on the site or your receipt."}</p>
    </article>
  );
}

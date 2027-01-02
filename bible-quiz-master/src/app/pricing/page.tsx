import Link from "next/link";
import type { Metadata } from "next";
import { FREE_LIMITS, PREMIUM_LIMITS, CHURCH_LIMITS } from "@/lib/access";
import { LEVELS } from "@/lib/adventure";
import { bankStats } from "@/lib/server-bank";
import { ebookReady, livePrices, managedPayments, paymentsEnabled } from "@/lib/stripe";
import { adminEnabled } from "@/lib/supabase/server";
import { TrackPage } from "@/components/TrackPage";
import { BuyButton } from "./BuyButton";

export const metadata: Metadata = { title: "Plans" };
export const revalidate = 3600;

export default async function Pricing() {
  const stats = bankStats();
  const prices = paymentsEnabled() && adminEnabled() ? await livePrices() : {};
  const freeLevels = LEVELS.filter((l) => l.free).length;

  const plans = [
    {
      id: "free", name: "Free", tag: "For everyone", price: undefined as string | undefined, note: "Always free, no account needed",
      points: [
        "Daily Challenge and streaks",
        `Bible Adventure levels 1–${freeLevels}`,
        `${stats.freeQuestions} sample questions in every other game`,
        `${stats.freeVerses} memory verses`,
        `Quizzes up to ${FREE_LIMITS.maxQuestions} questions`,
        "Family Bible Night",
        "XP, badges and certificates",
      ],
    },
    {
      id: "premium", name: "Premium", tag: "For individuals and families", price: prices.premium?.display, per: "one payment · 1 year",
      points: [
        `All ${stats.total} questions, every book`,
        `All ${LEVELS.length} Bible Adventure levels`,
        `All ${stats.verses} memory verses`,
        `Quizzes up to ${PREMIUM_LIMITS.maxQuestions} questions`,
        "Printable quizzes with answer keys",
        `Live competitions for up to ${PREMIUM_LIMITS.maxPlayers} players`,
      ],
    },
    {
      id: "church", name: "Church", tag: "For churches, schools and groups", price: prices.church?.display, per: "one payment · 1 year",
      points: [
        "Everything in Premium",
        `Live competitions for up to ${CHURCH_LIMITS.maxPlayers} players, with teams`,
        "Class quizzes with a results sheet",
        ...(ebookReady() ? ["The printable ebook for your teachers"] : []),
      ],
    },
  ];

  return (
    <div className="space-y-10">
      <div className="text-center">
        <TrackPage event="premium_view" />
        <h1 className="text-4xl font-bold">Plans</h1>
        <p className="mx-auto mt-2 max-w-xl muted">Start free. Upgrade once for a year: no subscription, nothing renews automatically.</p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {plans.map((p) => (
          <section key={p.id} className={`card flex flex-col ${p.id === "premium" ? "ring-2 ring-gold" : ""}`} aria-labelledby={`plan-${p.id}`}>
            <p className="eyebrow text-royal-ink">{p.tag}</p>
            <h2 id={`plan-${p.id}`} className="mt-1 text-2xl font-bold">{p.name}</h2>
            <p className="mt-3 min-h-10">
              {p.price ? <><span className="font-serif text-4xl font-bold">{p.price}</span>{p.per && <span className="ml-1 text-sm muted">{p.per}</span>}</> : <span className="muted">{"note" in p ? p.note : "One payment for a year"}</span>}
            </p>
            <ul className="mt-4 grow space-y-2 text-sm">
              {p.points.map((pt) => <li key={pt} className="flex gap-2"><span aria-hidden className="text-ok">✓</span>{pt}</li>)}
            </ul>
            <div className="mt-6">
              {p.id === "free" ? (
                <Link href="/play" className="btn-ghost w-full">Play now</Link>
              ) : p.price ? (
                <BuyButton product={p.id} label={`Get ${p.name}`} className={p.id === "premium" ? "btn-gold" : "btn-royal"} />
              ) : (
                <p className="text-center text-sm muted">Online checkout coming soon.</p>
              )}
            </div>
          </section>
        ))}
      </div>

      <section className="card grid items-center gap-6 md:grid-cols-[1fr_auto]">
        <div>
          <h2 className="text-2xl font-bold">The ebook</h2>
          <p className="mt-1 muted">A printable book of quizzes with answer keys and Bible references, for Sunday school, small groups and family devotions. Buy it here and it comes with a year of Premium on your account; printed copies include a code that unlocks Premium.</p>
          {!ebookReady() && <p className="mt-2 text-sm font-semibold">Coming soon.</p>}
        </div>
        <div className="flex min-w-56 flex-col gap-2">
          {prices.bundle && ebookReady() && <><p className="text-center"><span className="font-serif text-3xl font-bold">{prices.bundle.display}</span> <span className="text-sm muted">ebook + Premium</span></p><BuyButton product="bundle" label="Get the ebook" /></>}
          <Link href="/unlock" className="btn-ghost">I have a code</Link>
        </div>
      </section>

      <section className="card flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Planning your 2027?</h2>
          <p className="mt-1 muted">Our sister shop, The Abiding Year, has a Christian planner for the new year.</p>
        </div>
        <a href="https://theabidingyear.com/products/abiding-year-2027-planner?utm_source=quiz&utm_content=pricing" className="btn-ghost">See the 2027 planner</a>
      </section>

      <section className="mx-auto max-w-2xl space-y-4">
        <h2 className="text-2xl font-bold">Questions</h2>
        <details className="card"><summary className="cursor-pointer font-semibold">Is it a subscription?</summary><p className="mt-2 muted">No. You pay once and get a year. Nothing renews automatically; we&apos;ll never charge you again unless you choose to buy again.</p></details>
        <details className="card"><summary className="cursor-pointer font-semibold">How do I pay?</summary><p className="mt-2 muted">Checkout is handled by Stripe. Your card details go to Stripe, not to us. You&apos;ll need a free account first, so your purchase works on every device you sign in on.{managedPayments() && " Any sales tax or VAT for your country is added at checkout, and Stripe is the seller of record, so your receipt comes from Stripe."}</p></details>
        <details className="card"><summary className="cursor-pointer font-semibold">Can I get a refund?</summary><p className="mt-2 muted">Yes. Ask within 14 days for a full refund, no reason needed. See the <Link className="underline" href="/terms#refunds">refund policy</Link>.</p></details>
        <details className="card"><summary className="cursor-pointer font-semibold">Where do the questions come from?</summary><p className="mt-2 muted">Every question cites a verse, and every answer is checked automatically against the King James text. Questions are also reviewed by people before they&apos;re marked verified.</p></details>
      </section>
    </div>
  );
}

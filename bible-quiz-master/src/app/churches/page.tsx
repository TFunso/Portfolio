import type { Metadata } from "next";
import Link from "next/link";
import { CHURCH_LIMITS } from "@/lib/access";
import { CONTACT_EMAIL } from "@/lib/contact";
import { adminEnabled } from "@/lib/supabase/server";
import { InquiryForm } from "./InquiryForm";

export const metadata: Metadata = {
  title: "For churches and Christian schools",
  description: "Run Bible quiz competitions for your church or school. Ask for a free demo.",
};
export const dynamic = "force-dynamic";

export default function Churches() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold">For churches and Christian schools</h1>
        <p className="mt-2 muted">Run a Bible quiz night: one screen shows the questions and everyone answers on their phone.</p>
      </div>
      <ul className="card space-y-2 text-sm">
        <li>• Live competitions for up to {CHURCH_LIMITS.maxPlayers} players, with teams</li>
        <li>• Class quizzes: share one link and see every student&apos;s score</li>
        <li>• A quiz generator by book, topic and difficulty, with printable answer sheets</li>
      </ul>
      <p className="flex flex-wrap gap-3">
        <Link href="/compete" className="btn-royal">Try a competition</Link>
        <Link href="/generate" className="btn-ghost">Try the quiz generator</Link>
        <Link href="/pricing" className="btn-ghost">See plans</Link>
      </p>
      <section className="space-y-3" aria-labelledby="demo">
        <h2 id="demo" className="text-2xl font-bold">Ask for a free demo</h2>
        {adminEnabled() ? <InquiryForm /> : <p className="muted">{CONTACT_EMAIL ? <>Email us at <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</> : "The form is coming soon."}</p>}
      </section>
    </div>
  );
}

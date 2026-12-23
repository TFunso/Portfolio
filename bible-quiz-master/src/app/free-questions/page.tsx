import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { emailEnabled } from "@/lib/email";
import { SignupForm } from "./SignupForm";

export const metadata: Metadata = {
  title: "50 free Bible questions",
  description: "Get the free PDF: 50 Bible Questions Every Christian Should Know, with answers and Bible references.",
};
export const dynamic = "force-dynamic";

export default function FreeQuestions({ searchParams }: { searchParams: { confirmed?: string } }) {
  if (!emailEnabled()) notFound();
  if (searchParams.confirmed) {
    return (
      <div className="card mx-auto max-w-lg space-y-3 text-center">
        <h1 className="text-3xl font-bold">You&apos;re confirmed</h1>
        <p className="muted">Your PDF is on its way by email. You can also download it now.</p>
        <a className="btn-gold inline-block" href="/downloads/50-bible-questions.pdf" download>Download the PDF</a>
        <p><Link href="/play" className="underline">Play a quiz while you wait</Link></p>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-lg space-y-5">
      <div className="text-center">
        <p className="eyebrow text-royal-ink">Free PDF</p>
        <h1 className="mt-2 text-3xl font-bold">50 Bible Questions Every Christian Should Know</h1>
        <p className="mt-2 muted">With answers and the Bible reference for each one. Print it for family devotions, Sunday school or a small group.</p>
      </div>
      <SignupForm />
    </div>
  );
}

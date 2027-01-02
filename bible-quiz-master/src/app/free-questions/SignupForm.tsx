"use client";
import Link from "next/link";
import { useState } from "react";
import { currentSource } from "@/lib/sources";

export function SignupForm({ className = "card space-y-4", onSent }: { className?: string; onSent?: () => void } = {}) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("busy");
    setError(null);
    const r = await fetch("/api/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, consent, website, from: currentSource() }) }).catch(() => null);
    if (r?.ok) {
      onSent?.();
      return setState("sent");
    }
    const d = (await r?.json().catch(() => ({}))) as { error?: string } | undefined;
    setError(d?.error ?? "Something went wrong. Please try again.");
    setState("idle");
  };

  if (state === "sent") return <p className="card text-center" role="status"><strong>Check your inbox.</strong> Click the link in our email to confirm, and we&apos;ll send the PDF.</p>;
  return (
    <form className={className} onSubmit={submit}>
      <label className="block"><span className="label">Your email</span><input className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={website} onChange={(e) => setWebsite(e.target.value)} />
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" className="mt-1 h-5 w-5 shrink-0" required checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>Email me the PDF and a few short emails about Bible Quiz Master. I can unsubscribe at any time. For people aged 13 and over. See <Link href="/privacy" className="underline">Privacy</Link>.</span>
      </label>
      {error && <p className="text-bad" role="alert">{error}</p>}
      <button className="btn-gold w-full" disabled={state === "busy"}>{state === "busy" ? "Sending…" : "Send me the PDF"}</button>
    </form>
  );
}

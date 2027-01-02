"use client";
import Link from "next/link";
import { useState } from "react";
import { useProgress } from "@/components/ProgressProvider";
import { currentSource } from "@/lib/sources";

/** Set while someone is creating an account in order to buy. */
export const BUYING = "bqm-buying";

export function BuyButton({ product, label, className = "btn-gold" }: { product: string; label: string; className?: string }) {
  const { me } = useProgress();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!me) return <span className={`${className} w-full opacity-60`}>{label}</span>;
  if (!me.user) {
    // Buying needs an account, so say what comes next and remember they were on the way to checkout.
    const remember = () => {
      try {
        localStorage.setItem(BUYING, "1");
      } catch {
        /* storage blocked: the account page just won't offer the way back */
      }
    };
    return (
      <div className="space-y-3">
        <Link href="/account" onClick={remember} className={`${className} w-full`}>{label}</Link>
        <p className="text-center text-xs muted">First a free account with your email, then secure checkout.</p>
      </div>
    );
  }

  const buy = async () => {
    setBusy(true);
    setError(null);
    const r = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ product, from: currentSource() }) });
    const d = (await r.json().catch(() => ({}))) as { url?: string; error?: string };
    if (d.url) return location.assign(d.url);
    setBusy(false);
    setError(d.error ?? "Could not start checkout.");
  };
  return (
    <div className="space-y-1">
      <button className={`${className} w-full`} onClick={buy} disabled={busy}>{busy ? "Opening secure checkout…" : label}</button>
      {error && <p className="text-sm text-bad" role="alert">{error}</p>}
    </div>
  );
}

"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { SignupForm } from "@/app/free-questions/SignupForm";

const KEY = "bqm-signup-card-v1";
const Enabled = createContext(false);

/** The layout says whether email sign-up is set up; without it the card never shows. */
export function SignupEnabled({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  return <Enabled.Provider value={enabled}>{children}</Enabled.Provider>;
}

/** Optional offer of the free PDF. Gone for good on this device after signing up or "No thanks". */
export function SignupCard() {
  const enabled = useContext(Enabled);
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      setShow(!localStorage.getItem(KEY));
    } catch {
      setShow(true);
    }
  }, []);
  const remember = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* private browsing: the card simply comes back next visit */
    }
  };
  if (!enabled || !show) return null;
  return (
    <section className="card space-y-3 border-gold bg-gold-soft" aria-labelledby="free-pdf">
      <div>
        <p className="eyebrow text-gold-ink">Free PDF</p>
        <h2 id="free-pdf" className="text-xl font-bold">Get 50 free Bible questions</h2>
        <p className="mt-1 text-sm muted">With answers and Bible references, ready to print for family devotions or Sunday school.</p>
      </div>
      <SignupForm className="space-y-3" onSent={remember} />
      <button type="button" className="text-sm underline muted" onClick={() => { remember(); setShow(false); }}>No thanks</button>
    </section>
  );
}

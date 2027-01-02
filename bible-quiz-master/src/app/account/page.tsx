"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useProgress } from "@/components/ProgressProvider";
import { newProgress } from "@/lib/progress";
import { browserSupabase } from "@/lib/supabase/browser";
import { BUYING } from "@/app/pricing/BuyButton";

const PLAN_NAME = { free: "Free", premium: "Premium", church: "Church" } as const;

// The email we're waiting on, kept so the code box is still there after a visit to the mail app.
const PENDING = "bqm-signin-email";
const PENDING_MS = 60 * 60 * 1000;
const forget = () => {
  try {
    localStorage.removeItem(PENDING);
  } catch {
    /* storage blocked: nothing was kept */
  }
};

function Account() {
  const { me, syncState, replace, refreshMe } = useProgress();
  const params = useSearchParams();
  const justPaid = params.get("paid") === "1";
  const [waited, setWaited] = useState(0);
  // After Stripe, access arrives by webhook a few seconds later: check again until it shows.
  useEffect(() => {
    if (!justPaid || !me?.user || me.paid || waited >= 10) return;
    const t = setTimeout(() => { refreshMe(); setWaited((w) => w + 1); }, 2000);
    return () => clearTimeout(t);
  }, [justPaid, me, waited, refreshMe]);
  const [email, setEmail] = useState("");
  const [old, setOld] = useState(false);
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "verifying">("idle");
  const [error, setError] = useState<string | null>(params.get("error") === "link" ? "That sign-in link has expired or was already used. Send yourself a new one." : null);
  const [inApp, setInApp] = useState(false);
  const [buying, setBuying] = useState(false);
  const sb = browserSupabase();
  useEffect(() => {
    try {
      // A finished purchase ends the reminder.
      if (justPaid) localStorage.removeItem(BUYING);
      else setBuying(localStorage.getItem(BUYING) === "1");
    } catch {
      /* storage blocked */
    }
    setInApp(window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true);
    try {
      const p = JSON.parse(localStorage.getItem(PENDING) ?? "null") as { email: string; at: number } | null;
      if (p && Date.now() - p.at < PENDING_MS) {
        setEmail(p.email);
        setState("sent");
      } else forget();
    } catch {
      forget();
    }
  }, [justPaid]);
  useEffect(() => {
    if (me?.user) forget();
  }, [me]);

  if (!me) return <p>Loading…</p>;

  if (!me.features.accounts || !sb) {
    return (
      <div className="card mx-auto max-w-xl space-y-3">
        <h1 className="text-2xl font-bold">Accounts are coming soon</h1>
        <p className="muted">Your progress, streak and badges are saved on this device. You can make a backup file in <Link href="/settings" className="underline">Settings</Link> and restore it on another device.</p>
      </div>
    );
  }

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setState("sending");
    const { error } = await sb.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: `${location.origin}/auth/callback?next=/account` } });
    if (error) {
      setState("idle");
      setError(error.status === 429 ? "Too many sign-in emails. Please wait a minute and try again." : "Could not send the email. Check the address and try again.");
    } else {
      setState("sent");
      try {
        localStorage.setItem(PENDING, JSON.stringify({ email: email.trim(), at: Date.now() }));
      } catch {
        /* storage blocked: the box just won't survive a reload */
      }
    }
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setState("verifying");
    const { error } = await sb.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "email" });
    if (error) {
      setState("sent");
      setError("That code didn't work. Check it, or use the link in the email.");
    } else {
      forget();
      location.assign("/account");
    }
  };

  if (!me.user) {
    return (
      <div className="mx-auto max-w-xl space-y-6">
        <div>
          {buying && <p className="eyebrow text-royal-ink">Step 1 of 2, then secure checkout</p>}
          <h1 className="text-3xl font-bold">Sign in or create an account</h1>
          <p className="mt-2 muted">Free. Keeps your progress, streak and badges on every device, and links your purchases and ebook code to you. No password: we email you a sign-in link.</p>
        </div>
        {state === "sent" || state === "verifying" ? (
          <section className="card space-y-4" aria-live="polite">
            <p className="text-lg font-semibold">Check your email</p>
            <p className="muted">
              We sent an email to <strong>{email}</strong>. {inApp ? "Type the code from it below. The link in the email opens your browser, not this app." : "Open the link on this device, or type the code below."} It can take a minute; check spam if it doesn&apos;t arrive.
            </p>
            <form onSubmit={verify} className="space-y-2">
              <label className="label" htmlFor="otp">Code from the email</label>
              <div className="flex gap-2">
                <input id="otp" className="field tracking-widest" inputMode="numeric" autoComplete="one-time-code" maxLength={10} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
                <button className="btn-primary shrink-0 whitespace-nowrap" disabled={code.length < 6 || state === "verifying"}>Sign in</button>
              </div>
            </form>
            {error && <p className="text-bad" role="alert">{error}</p>}
            <button className="text-sm underline" onClick={() => { forget(); setState("idle"); setCode(""); }}>Use a different email</button>
          </section>
        ) : (
          <form className="card space-y-4" onSubmit={send}>
            <label className="block">
              <span className="label">Email</span>
              <input className="field" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label className="flex items-start gap-3">
              <input type="checkbox" className="mt-1 h-5 w-5" checked={old} onChange={(e) => setOld(e.target.checked)} required />
              <span className="text-sm">I am 13 or older. <span className="muted">Children under 13 can play without an account; a parent or teacher can create one and share the device.</span></span>
            </label>
            {error && <p className="text-bad" role="alert">{error}</p>}
            <button className="btn-primary w-full" disabled={!old || state === "sending"}>{state === "sending" ? "Sending…" : "Email me a sign-in link"}</button>
            <p className="text-xs muted">By continuing you agree to the <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy policy</Link>.</p>
          </form>
        )}
      </div>
    );
  }

  const signOut = async (clearDevice: boolean) => {
    await sb.auth.signOut();
    if (clearDevice) replace(newProgress());
    location.assign("/account");
  };

  const remove = async () => {
    if (!confirm("Delete your account? Your saved progress will be erased from our servers. This can't be undone. Any purchase stays on record for accounting, but will no longer be linked to you.")) return;
    const r = await fetch("/api/account", { method: "DELETE" });
    if (!r.ok) return setError("Could not delete the account. Please contact us.");
    await sb.auth.signOut();
    replace(newProgress());
    location.assign("/");
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="text-3xl font-bold">Your account</h1>
      {justPaid && (
        <p className={`notice ${me.paid ? "bg-ok-soft" : ""}`} role="status">
          {me.paid ? "Thank you! Your purchase is active." : waited >= 10 ? "Payment received. Your access is taking longer than usual to appear; refresh in a minute, or contact us with your Stripe receipt." : "Thank you! Confirming your payment with Stripe…"}
        </p>
      )}
      {buying && me.plan === "free" && (
        <section className="card space-y-3 border-gold bg-gold-soft">
          <h2 className="text-xl font-bold">Step 2 of 2: finish your purchase</h2>
          <Link href="/pricing" className="btn-gold">Continue to checkout</Link>
        </section>
      )}
      <section className="card space-y-2">
        <p className="text-sm muted">Signed in as</p>
        <p className="text-lg font-semibold break-all">{me.user.email}</p>
        <p className="text-sm muted">{syncState === "error" ? "Couldn't reach the server. Progress is safe on this device and will save when you're back online." : "Your progress is saved to this account."}</p>
      </section>

      <section className="card space-y-3">
        <h2 className="text-xl font-bold">Your plan</h2>
        <p className="text-lg"><strong>{PLAN_NAME[me.plan]}</strong>{me.expiresAt && <span className="muted"> · until {new Date(me.expiresAt).toLocaleDateString()}</span>}</p>
        {me.plan === "free" ? (
          <div className="flex flex-wrap gap-2">
            <Link href="/pricing" className="btn-gold btn-sm">See plans</Link>
            <Link href="/unlock" className="btn-ghost btn-sm">I have an ebook code</Link>
          </div>
        ) : (
          me.source === "code" && <p className="text-sm muted">This device was unlocked with a code. <Link href="/unlock" className="underline">Enter it again</Link> while signed in to link it to your account.</p>
        )}
      </section>

      {me.user.ebook && (
        <section className="card space-y-2">
          <h2 className="text-xl font-bold">Your ebook</h2>
          <a href="/api/ebook" className="btn-gold btn-sm">Download the PDF</a>
        </section>
      )}

      {(me.user.role === "admin" || me.user.role === "reviewer") && (
        <section className="card space-y-2">
          <h2 className="text-xl font-bold">Team tools</h2>
          <div className="flex flex-wrap gap-2">
            <Link href="/review" className="btn-royal btn-sm">Review questions</Link>
            {me.user.role === "admin" && <Link href="/admin" className="btn-ghost btn-sm">Admin dashboard</Link>}
          </div>
        </section>
      )}

      <section className="card space-y-3">
        <h2 className="text-xl font-bold">Sign out</h2>
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost btn-sm" onClick={() => signOut(false)}>Sign out</button>
          <button className="btn-ghost btn-sm" onClick={() => signOut(true)}>Sign out and clear this device</button>
        </div>
        <p className="text-xs muted">Use &ldquo;clear this device&rdquo; on a shared or church computer.</p>
      </section>

      <section className="space-y-2">
        <button className="text-sm text-bad underline" onClick={remove}>Delete my account</button>
        {error && <p className="text-bad" role="alert">{error}</p>}
      </section>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Account />
    </Suspense>
  );
}

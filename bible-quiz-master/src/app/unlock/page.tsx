"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

interface Me {
  plan: "free" | "premium";
  expiresAt?: string;
}

export default function UnlockPage() {
  const [me, setMe] = useState<Me | null>(null);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => fetch("/api/me").then((r) => r.json()).then(setMe).catch(() => {});
  useEffect(() => {
    load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/unlock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
      const d = await r.json();
      setMsg(d.ok ? { ok: true, text: "Unlocked. You now have the full question bank on this device." } : { ok: false, text: d.error });
      if (d.ok) setCode("");
      await load();
    } catch {
      setMsg({ ok: false, text: "Could not reach the server. Try again." });
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    await fetch("/api/unlock", { method: "DELETE" });
    await load();
  };

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Unlock the full question bank</h1>
        <p className="mt-2 text-navy/75">Your access code is on the last page of the ebook, or in your purchase email. It looks like BQM-XXXXXX-XXXXXXXX.</p>
      </div>

      {me?.plan === "premium" ? (
        <div className="card space-y-3">
          <p className="font-semibold text-green-700">Full access is active on this device.</p>
          {me.expiresAt && <p className="text-sm text-navy/70">Access until {new Date(me.expiresAt).toLocaleDateString()}.</p>}
          <div className="flex gap-3">
            <Link href="/generate" className="btn-primary">Build a quiz</Link>
            <button className="btn-ghost" onClick={signOut}>Remove from this device</button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="card space-y-4">
          <label className="block">
            <span className="label">Access code</span>
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required autoComplete="off" spellCheck={false} placeholder="BQM-XXXXXX-XXXXXXXX" className="w-full rounded-lg border border-navy/20 px-4 py-3 font-mono text-lg tracking-wider" />
          </label>
          <button className="btn-gold w-full" disabled={busy || !code.trim()}>{busy ? "Checking…" : "Unlock"}</button>
          {msg && <p role="status" className={msg.ok ? "text-green-700" : "text-red-700"}>{msg.text}</p>}
        </form>
      )}

      <div className="card text-sm text-navy/75">
        <h2 className="font-sans text-base font-semibold text-navy">What you get</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Every question in the bank, not just the free sample</li>
          <li>Quizzes of up to 100 questions</li>
          <li>Printable quizzes with separate answer sheets</li>
        </ul>
      </div>
    </div>
  );
}

"use client";
import Link from "next/link";
import { useState } from "react";
import { useProgress } from "@/components/ProgressProvider";

export default function UnlockPage() {
  const { me, refreshMe } = useProgress();
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/unlock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
      const d = await r.json();
      setMsg(d.ok ? { ok: true, text: d.linked ? "Unlocked and linked to your account: Premium now works on every device you sign in on." : "Unlocked on this device." } : { ok: false, text: d.error });
      if (d.ok) setCode("");
      await refreshMe();
    } catch {
      setMsg({ ok: false, text: "Could not reach the server. Try again." });
    } finally {
      setBusy(false);
    }
  };

  const removeFromDevice = async () => {
    await fetch("/api/unlock", { method: "DELETE" });
    await refreshMe();
  };

  const canLink = me?.features.accounts && me.user && me.source === "code";
  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Enter your ebook code</h1>
        <p className="mt-2 muted">Your access code is on the last page of the ebook, or in your purchase email. It looks like BQM-XXXXXX-XXXXXXXX. It unlocks Premium for a year.</p>
      </div>

      {me?.paid && !canLink ? (
        <div className="card space-y-3">
          <p className="font-semibold text-ok">{me.plan === "church" ? "Church" : "Premium"} is active{me.source === "account" ? " on your account" : " on this device"}.</p>
          {me.expiresAt && <p className="text-sm muted">Access until {new Date(me.expiresAt).toLocaleDateString()}.</p>}
          <div className="flex flex-wrap gap-3">
            <Link href="/play" className="btn-primary">Play</Link>
            {me.source === "code" && <button className="btn-ghost" onClick={removeFromDevice}>Remove from this device</button>}
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="card space-y-4">
          {canLink && <p className="notice">Premium is on this device. Enter the code again to link it to your account ({me?.user?.email}).</p>}
          <label className="block">
            <span className="label">Access code</span>
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required autoComplete="off" spellCheck={false} placeholder="BQM-XXXXXX-XXXXXXXX" className="field px-4 py-3 font-mono text-lg tracking-wider" />
          </label>
          <button className="btn-gold w-full" disabled={busy || !code.trim()}>{busy ? "Checking…" : canLink ? "Link to my account" : "Unlock"}</button>
          {msg && <p role="status" className={msg.ok ? "text-ok" : "text-bad"}>{msg.text}</p>}
          {me?.features.accounts && !me.user && <p className="text-sm muted"><Link href="/account" className="underline">Sign in first</Link> to link the code to your account, so it works on all your devices.</p>}
        </form>
      )}

      <div className="card text-sm">
        <h2 className="text-base font-semibold">What Premium includes</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 muted">
          <li>Every question in the bank, and all eight Bible Adventure levels</li>
          <li>Every memory verse in Verse Master</li>
          <li>Quizzes of up to 100 questions, printable with answer sheets</li>
          <li>Live competitions for up to 12 players</li>
        </ul>
        <p className="mt-3"><Link href="/pricing" className="font-semibold underline">Compare plans</Link></p>
      </div>
    </div>
  );
}

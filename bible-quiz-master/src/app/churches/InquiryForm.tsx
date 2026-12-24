"use client";
import Link from "next/link";
import { useState } from "react";
import { currentSource } from "@/lib/sources";

const EMPTY = { name: "", email: "", church: "", city: "", state: "", message: "", website: "" };

export function InquiryForm() {
  const [form, setForm] = useState(EMPTY);
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("busy");
    setError(null);
    const r = await fetch("/api/inquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, from: currentSource() }) }).catch(() => null);
    if (r?.ok) return setState("sent");
    const d = (await r?.json().catch(() => ({}))) as { error?: string } | undefined;
    setError(d?.error ?? "Something went wrong. Please try again.");
    setState("idle");
  };

  const field = (key: keyof typeof EMPTY, label: string, max: number, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block"><span className="label">{label}</span><input className="field" maxLength={max} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...extra} /></label>
  );

  if (state === "sent") return <p className="card" role="status"><strong>Thank you.</strong> We&apos;ll reply by email.</p>;
  return (
    <form className="card space-y-4" onSubmit={submit}>
      {field("name", "Your name", 100, { required: true, autoComplete: "name" })}
      {field("email", "Your email", 200, { required: true, type: "email", autoComplete: "email" })}
      {field("church", "Church or school", 150, { required: true })}
      <div className="grid gap-4 sm:grid-cols-2">
        {field("city", "City", 80)}
        {field("state", "State", 40)}
      </div>
      <label className="block"><span className="label">What would you like to do? (optional)</span><textarea className="field" rows={4} maxLength={2000} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
      <p className="text-xs muted">We use these details only to reply to you. See <Link href="/privacy" className="underline">Privacy</Link>.</p>
      {error && <p className="text-bad" role="alert">{error}</p>}
      <button className="btn-royal w-full" disabled={state === "busy"}>{state === "busy" ? "Sending…" : "Request a demo"}</button>
    </form>
  );
}

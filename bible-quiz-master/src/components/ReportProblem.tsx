"use client";
import { useState } from "react";
import { useProgress } from "./ProgressProvider";

/** Lets players flag a question they think is wrong. Reports go to the review queue. */
export function ReportProblem({ questionId }: { questionId: string }) {
  const { me } = useProgress();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  if (!me?.features.accounts) return null;
  if (state === "sent") return <p className="mt-3 text-sm text-ok" role="status">Thanks. A reviewer will check this question.</p>;
  if (!open)
    return (
      <button type="button" className="mt-3 text-sm text-ink/60 underline" onClick={() => setOpen(true)}>
        Report a problem with this question
      </button>
    );
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending");
    const r = await fetch("/api/report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ questionId, message: text }) }).catch(() => null);
    setState(r?.ok ? "sent" : "error");
  };
  return (
    <form onSubmit={send} className="mt-3 space-y-2">
      <label className="block text-sm font-semibold" htmlFor={`report-${questionId}`}>What&apos;s wrong with it?</label>
      <textarea id={`report-${questionId}`} className="field min-h-[80px] text-sm" maxLength={500} required value={text} onChange={(e) => setText(e.target.value)} placeholder="For example: the verse doesn't say this, or two answers could be right." />
      <div className="flex gap-2">
        <button className="btn-primary btn-sm" disabled={state === "sending" || !text.trim()}>Send report</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setOpen(false)}>Cancel</button>
      </div>
      {state === "error" && <p className="text-sm text-bad">Could not send. Try again later.</p>}
    </form>
  );
}

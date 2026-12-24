"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { clearStarted, reportSignup, trackGameCompleted } from "@/lib/analytics";
import type { Limits, Plan } from "@/lib/access";
import { mergeProgress, newProgress, normalizeProgress, recordResult, type Gains, type GameResult, type Profile, type Progress } from "@/lib/progress";

const KEY = "bqm-progress-v1";

export interface Me {
  plan: Plan;
  paid: boolean;
  expiresAt?: string;
  source?: "code" | "account";
  limits: Limits;
  user: { email: string; role: "player" | "reviewer" | "admin"; ebook: boolean } | null;
  features: { accounts: boolean; payments: boolean };
}

interface Ctx {
  progress: Progress;
  ready: boolean;
  me: Me | null;
  record: (r: GameResult) => Gains;
  updateProfile: (patch: Partial<Profile>) => void;
  replace: (p: Progress) => void;
  refreshMe: () => Promise<Me | null>;
  syncState: "off" | "saving" | "saved" | "error";
}

const ProgressContext = createContext<Ctx | null>(null);

function load(): Progress {
  try {
    return normalizeProgress(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    return newProgress();
  }
}

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<Progress>(() => newProgress(new Date(0)));
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [syncState, setSyncState] = useState<Ctx["syncState"]>("off");
  const latest = useRef(progress);
  const signedIn = useRef(false);
  const pushTimer = useRef<ReturnType<typeof setTimeout>>();

  const persist = useCallback((p: Progress) => {
    latest.current = p;
    setProgress(p);
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
    } catch {
      /* storage full or blocked: keep going in memory */
    }
  }, []);

  const push = useCallback(() => {
    if (!signedIn.current) return;
    clearTimeout(pushTimer.current);
    setSyncState("saving");
    pushTimer.current = setTimeout(() => {
      fetch("/api/progress", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(latest.current) })
        .then((r) => setSyncState(r.ok ? "saved" : "error"))
        .catch(() => setSyncState("error"));
    }, 800);
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      const m = (await fetch("/api/me", { cache: "no-store" }).then((r) => r.json())) as Me;
      setMe(m);
      return m;
    } catch {
      return null;
    }
  }, []);

  // Load device progress, then merge with the account copy when signed in.
  useEffect(() => {
    const local = load();
    persist(local);
    setReady(true);
    refreshMe().then(async (m) => {
      if (!m?.user || !m.features.accounts) return;
      signedIn.current = true;
      reportSignup();
      try {
        const r = await fetch("/api/progress", { cache: "no-store" });
        if (!r.ok) throw new Error();
        const { progress: remote } = (await r.json()) as { progress: unknown };
        const merged = remote ? mergeProgress(latest.current, normalizeProgress(remote)) : latest.current;
        persist(merged);
        push();
      } catch {
        setSyncState("error");
      }
    });
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) persist(load());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [persist, push, refreshMe]);

  // A game left unfinished on another page counts as abandoned, so the next one is a new start.
  const path = usePathname();
  useEffect(() => clearStarted(), [path]);

  const record = useCallback(
    (r: GameResult) => {
      const firstGame = latest.current.stats.games === 0;
      const { progress: next, gains } = recordResult(latest.current, r);
      trackGameCompleted(r.mode, r.answers.filter((a) => a.correct).length, r.answers.length, firstGame);
      persist(next);
      push();
      const stats = r.answers.filter((a) => a.id).map((a) => ({ id: a.id, correct: a.correct }));
      if (stats.length) fetch("/api/answers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(stats), keepalive: true }).catch(() => {});
      return gains;
    },
    [persist, push],
  );

  const updateProfile = useCallback(
    (patch: Partial<Profile>) => {
      persist({ ...latest.current, profile: { ...latest.current.profile, ...patch }, updatedAt: new Date().toISOString() });
      push();
    },
    [persist, push],
  );

  const replace = useCallback(
    (p: Progress) => {
      persist(p);
      push();
    },
    [persist, push],
  );

  return <ProgressContext.Provider value={{ progress, ready, me, record, updateProfile, replace, refreshMe, syncState }}>{children}</ProgressContext.Provider>;
}

export function useProgress(): Ctx {
  const c = useContext(ProgressContext);
  if (!c) throw new Error("useProgress must be used inside ProgressProvider");
  return c;
}

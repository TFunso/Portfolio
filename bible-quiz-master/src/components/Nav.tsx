"use client";
import { Art } from "./Art";
import Link from "next/link";
import { Icon, type IconName } from "./Icon";
import { Lumi } from "./Lumi";
import { usePathname } from "next/navigation";
import { levelInfo } from "@/lib/progress";
import { useProgress } from "./ProgressProvider";

const SECTIONS: { href: string; label: string; icon: IconName; match: string[] }[] = [
  { href: "/play", label: "Play", icon: "play", match: ["/play", "/adventure", "/ladder", "/speed", "/daily", "/family", "/quiz", "/leaderboard"] },
  { href: "/learn", label: "Learn", icon: "book", match: ["/learn", "/verses", "/practice"] },
  { href: "/generate", label: "Create", icon: "create", match: ["/generate", "/print", "/class"] },
  { href: "/compete", label: "Compete", icon: "trophy", match: ["/compete"] },
  { href: "/progress", label: "Progress", icon: "star", match: ["/progress", "/certificate"] },
];

const isActive = (path: string, match: string[]) => match.some((m) => path === m || path.startsWith(`${m}/`));

export function Header() {
  const path = usePathname() ?? "/";
  const { progress, ready, me } = useProgress();
  const info = levelInfo(progress.xp);
  return (
    <header className="no-print sticky top-0 z-40 border-b-[3px] border-edge bg-brand text-on-brand">
      <nav className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5" aria-label="Main">
        <Link href="/" className="flex items-center gap-2 font-serif text-lg font-bold">
          <Lumi className="h-9 w-9" />
          <span className="text-sm leading-tight min-[380px]:text-lg">Bible Quiz Master</span>
        </Link>
        <div className="hidden items-center gap-1 text-sm md:flex">
          {SECTIONS.map((s) => (
            <Link key={s.href} href={s.href} aria-current={isActive(path, s.match) ? "page" : undefined} className={`rounded-lg px-3 py-2 hover:bg-white/10 ${isActive(path, s.match) ? "bg-white/15 font-semibold" : ""}`}>
              {s.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-1.5 text-sm">
          {ready && progress.stats.games > 0 && (
            <Link href="/progress" className="hidden rounded-full border-2 border-edge bg-surface px-3 py-1 font-serif font-bold text-ink sm:inline-block" title={`${progress.xp} XP`}>
              Lv {info.level} · <Art e="🔥" className="h-4 w-4 align-text-bottom" /> {progress.streak.current}
            </Link>
          )}
          <Link href="/settings" className="grid h-10 w-10 place-items-center rounded-lg hover:bg-white/10" aria-label="Settings">
            <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68 1.65 1.65 0 0 0 10 3.17V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </Link>
          {me?.user ? (
            <Link href="/account" className="rounded-lg px-3 py-2 hover:bg-white/10">Account</Link>
          ) : me?.paid ? null : (
            <Link href="/pricing" className="rounded-xl border-2 border-edge bg-gold px-3 py-1.5 font-serif font-bold text-[#2A1C5E] shadow-btn hover:brightness-105">Upgrade</Link>
          )}
        </div>
      </nav>
    </header>
  );
}

export function BottomTabs() {
  const path = usePathname() ?? "/";
  if (path.startsWith("/compete/host") || path.startsWith("/print") || path.startsWith("/certificate")) return null;
  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-edge bg-surface md:hidden" aria-label="Sections">
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {SECTIONS.map((s) => {
          const active = isActive(path, s.match);
          return (
            <li key={s.href}>
              <Link href={s.href} aria-current={active ? "page" : undefined} className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-xs ${active ? "bg-royal-soft font-extrabold text-royal-ink" : "font-bold text-ink/70"}`}>
                <Icon name={s.icon} className={`h-7 w-7 transition-transform ${active ? "scale-110" : ""}`} />
                {s.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

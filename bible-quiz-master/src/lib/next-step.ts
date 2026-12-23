/**
 * "What should I do next?" for the homepage and the end of setup. Pure functions over the
 * player's own progress, so every suggestion reflects what they have actually done.
 */
import { LEVELS } from "./adventure";
import { CATEGORIES } from "./catalog";
import { daysBetween, dayKey, KNOWLEDGE, topicInsights, type Progress } from "./progress";
import { DEFAULT_SETTINGS, settingsToQuery } from "./quiz";

export interface NextStep {
  href: string;
  label: string;
  reason: string;
}

/** The Daily Challenge key: the same UTC date the /daily page seeds its quiz with. */
export function dailyKey(now: Date): string {
  return String(now.getUTCFullYear() * 10000 + (now.getUTCMonth() + 1) * 100 + now.getUTCDate());
}

/** Today's Daily Challenge score as a percent, or null if not played yet. */
export function dailyScore(p: Progress, now: Date): number | null {
  const v = p.daily[dailyKey(now)];
  return v === undefined ? null : v;
}

/**
 * The streak as it stands today. The saved number only changes when a game is played, so a
 * streak that has lapsed would otherwise still show its old value. One missed day can still
 * be saved by the weekly free pass, so it counts as alive until the gap is two days or more
 * without a pass.
 */
export function liveStreak(p: Progress, now: Date): number {
  const { lastDay, current, freezes } = p.streak;
  if (!lastDay) return 0;
  const gap = daysBetween(lastDay, dayKey(now));
  if (gap <= 1) return current;
  if (gap === 2 && freezes > 0) return current;
  return 0;
}

export const nextAdventureLevel = (p: Progress) => LEVELS.find((l) => !p.adventure[String(l.id)]?.passedAt);
export const passedLevelCount = (p: Progress) => LEVELS.filter((l) => p.adventure[String(l.id)]?.passedAt).length;
export const masteredVerseCount = (p: Progress) => Object.values(p.verses).filter((v) => v.mastered).length;

const smartPractice: NextStep = { href: "/practice", label: "Smart Practice", reason: "Questions adjust to you as you answer, so you're always learning something new." };

function adventureStep(p: Progress): NextStep | null {
  const level = nextAdventureLevel(p);
  if (!level) return null;
  const started = p.adventure[String(level.id)];
  return {
    href: `/adventure/${level.id}`,
    label: `Bible Adventure, level ${level.id}: ${level.title}`,
    reason: started ? `Your best on this level is ${started.best}%. Score 80% to unlock the next one.` : level.id === 1 ? "Start the journey from Creation to Revelation, one level at a time." : "You unlocked this level. Score 80% to open the next one.",
  };
}

/** One suggestion, chosen from the player's goal and progress. `seed` keeps it a pure function. */
export function nextStep(p: Progress, seed = 1): NextStep {
  switch (p.profile.goal) {
    case "knowledge": {
      const weakest = topicInsights(p).weak[0];
      if (!weakest) return smartPractice;
      const query = settingsToQuery({ ...DEFAULT_SETTINGS, categories: [weakest.category], difficulties: KNOWLEDGE[p.profile.knowledge].difficulties, count: 10, seed });
      const name = CATEGORIES[weakest.category] ?? weakest.category;
      return { href: `/quiz?${query}`, label: `Practise ${name}`, reason: `Your weakest topic so far, at ${weakest.percent}%. Ten questions to build it up.` };
    }
    case "memorize": {
      const n = masteredVerseCount(p);
      return { href: "/verses", label: "Verse Master", reason: n ? `You've mastered ${n} verse${n === 1 ? "" : "s"}. Learn your next one today.` : "Learn your first memory verse: fill the gap, put it in order, name the reference." };
    }
    case "compete":
      return p.ladder.bestRung < 15
        ? { href: "/ladder", label: "Jacob's Ladder", reason: p.ladder.bestRung ? `Your best climb is ${p.ladder.bestRung} of 15 rungs. Go higher.` : "15 rungs from easy to advanced: the best warm-up for competition questions." }
        : { href: "/speed", label: "Speed Challenge", reason: "You've reached the top of the ladder. Now build speed against the clock." };
    case "family":
      return { href: "/family", label: "Family Bible Night", reason: "Everyone takes turns on one screen. Great for an evening together." };
    case "basics":
    default:
      return adventureStep(p) ?? smartPractice;
  }
}

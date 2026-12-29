/** Weekly Leaderboard rules. Pure, so they can be tested. */
import { cleanName } from "../compete/logic";

export const TIME_ZONE = "America/Los_Angeles";
export const QUESTIONS_PER_DAY = 10;
export const SECONDS_PER_QUESTION = 20;
export const BOARD_SIZE = 20;

/** The leaderboard's calendar day (Pacific time), as YYYY-MM-DD. */
export const boardDay = (now: Date): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

/** Adds days to a YYYY-MM-DD key. */
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** The Monday of the week the day falls in. */
export const weekOf = (day: string): string => addDays(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));

// Matched anywhere in the name, even with spaces or symbols swapped in.
const NEVER_ANYWHERE = ["fuck", "shit", "bitch", "nigger", "nigga", "faggot", "cunt", "pussy", "whore", "porn", "penis", "vagina", "asshole", "bastard", "slut", "rapist", "hitler"];
// Matched only as a whole word, because they appear inside ordinary names.
const NEVER_WORD = ["ass", "sex", "sexy", "dick", "cock", "fag", "cum", "tit", "tits", "anal", "rape", "nazi", "satan", "devil", "damn", "hell", "kill", "admin"];
const LOOKALIKE: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t" };

/** A nickname fit to show in public, or the reason it isn't. */
export function checkNickname(value: unknown): { name: string } | { error: string } {
  const name = cleanName(value).slice(0, 20).trim();
  if ([...name].filter((c) => /\p{L}/u.test(c)).length < 2) return { error: "Type a nickname with at least two letters." };
  if (/\d{5,}/.test(name.replace(/[ .\-_]/g, ""))) return { error: "Leave phone numbers and other long numbers out of your nickname." };
  if (/\.(com|net|org)\b/i.test(name)) return { error: "Leave website addresses out of your nickname." };
  const plain = name.toLowerCase().replace(/[013457]/g, (d) => LOOKALIKE[d]);
  const joined = plain.replace(/[^\p{L}]/gu, "");
  const words = plain.split(/[^\p{L}]+/u);
  if (NEVER_ANYWHERE.some((w) => joined.includes(w)) || NEVER_WORD.some((w) => words.includes(w))) return { error: "Please choose a different nickname." };
  return { name };
}

export const nameKey = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

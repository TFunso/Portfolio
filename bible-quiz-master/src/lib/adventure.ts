import type { Question } from "./types";

export interface AdventureLevel {
  id: number;
  title: string;
  subtitle: string;
  summary: string;
  icon: string;
  free: boolean;
  /** Which questions belong to the level. */
  includes: (q: Pick<Question, "book" | "chapter">) => boolean;
}

const books = (...names: string[]) => (q: Pick<Question, "book">) => names.includes(q.book);

const HISTORY = ["1 Samuel", "2 Samuel", "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles", "Ezra", "Nehemiah", "Esther"];
const POETRY_PROPHETS = [
  "Job", "Psalms", "Proverbs", "Ecclesiastes", "Song of Solomon", "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel",
  "Hosea", "Joel", "Amos", "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi",
];
const GOSPELS = ["Matthew", "Mark", "Luke", "John"];

export const LEVELS: AdventureLevel[] = [
  { id: 1, title: "In the Beginning", subtitle: "Genesis 1–11", summary: "Creation, the garden of Eden, Noah and the flood, and the tower of Babel.", icon: "🌅", free: true, includes: (q) => q.book === "Genesis" && q.chapter <= 11 },
  { id: 2, title: "The Patriarchs", subtitle: "Genesis 12–50", summary: "Abraham, Isaac, Jacob and Joseph: God's promise passed from father to son.", icon: "⛺", free: true, includes: (q) => q.book === "Genesis" && q.chapter >= 12 },
  { id: 3, title: "Moses and the Exodus", subtitle: "Exodus to Deuteronomy", summary: "The burning bush, the plagues, the Red Sea, the law and the wilderness.", icon: "🔥", free: true, includes: books("Exodus", "Leviticus", "Numbers", "Deuteronomy") },
  { id: 4, title: "The Promised Land", subtitle: "Joshua, Judges, Ruth", summary: "Jericho, the judges from Deborah to Samson, and the faithfulness of Ruth.", icon: "🏞️", free: false, includes: books("Joshua", "Judges", "Ruth") },
  { id: 5, title: "Kings and Kingdoms", subtitle: "1 Samuel to Esther", summary: "Samuel, Saul, David, Solomon, Elijah, the exile and the return.", icon: "👑", free: false, includes: books(...HISTORY) },
  { id: 6, title: "Poets and Prophets", subtitle: "Job to Malachi", summary: "Psalms and Proverbs, Isaiah and Jeremiah, Daniel in Babylon and Jonah.", icon: "📜", free: false, includes: books(...POETRY_PROPHETS) },
  { id: 7, title: "The Life of Jesus", subtitle: "Matthew, Mark, Luke, John", summary: "His birth, teaching, parables, miracles, death and resurrection.", icon: "✝️", free: false, includes: books(...GOSPELS) },
  { id: 8, title: "The Early Church", subtitle: "Acts to Revelation", summary: "Pentecost, the apostles, Paul's journeys and letters, and John's vision.", icon: "🕊️", free: false, includes: (q) => !GOSPELS.includes(q.book) && ["Acts", "Romans", "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians", "Philippians", "Colossians", "1 Thessalonians", "2 Thessalonians", "1 Timothy", "2 Timothy", "Titus", "Philemon", "Hebrews", "James", "1 Peter", "2 Peter", "1 John", "2 John", "3 John", "Jude", "Revelation"].includes(q.book) },
];

export const levelById = (id: number) => LEVELS.find((l) => l.id === id);
export const ADVENTURE_QUESTIONS = 10;

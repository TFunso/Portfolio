import type { AgeGroup, Difficulty, QuestionType, Testament } from "./types";

export const BOOKS: { name: string; testament: Testament }[] = [
  "Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua", "Judges", "Ruth",
  "1 Samuel", "2 Samuel", "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles", "Ezra",
  "Nehemiah", "Esther", "Job", "Psalms", "Proverbs", "Ecclesiastes", "Song of Solomon",
  "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel", "Hosea", "Joel", "Amos",
  "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah",
  "Malachi",
].map((name) => ({ name, testament: "OT" as Testament })).concat(
  [
    "Matthew", "Mark", "Luke", "John", "Acts", "Romans", "1 Corinthians", "2 Corinthians",
    "Galatians", "Ephesians", "Philippians", "Colossians", "1 Thessalonians",
    "2 Thessalonians", "1 Timothy", "2 Timothy", "Titus", "Philemon", "Hebrews", "James",
    "1 Peter", "2 Peter", "1 John", "2 John", "3 John", "Jude", "Revelation",
  ].map((name) => ({ name, testament: "NT" as Testament })),
);

export const BOOK_NAMES = BOOKS.map((b) => b.name);

export function bookIndex(name: string): number {
  return BOOK_NAMES.indexOf(name);
}

export function testamentOf(book: string): Testament {
  const b = BOOKS.find((x) => x.name === book);
  if (!b) throw new Error(`Unknown book: ${book}`);
  return b.testament;
}

/** Categories. Add new ones here; the build fails on unknown categories so typos are caught. */
export const CATEGORIES: Record<string, string> = {
  creation: "Creation",
  characters: "Bible Characters",
  women: "Women of the Bible",
  history: "Bible History",
  geography: "Bible Geography",
  kings: "Kings and Kingdoms",
  prophets: "Prophets and Prophecies",
  miracles: "Miracles",
  parables: "Parables",
  "life-of-jesus": "Life of Jesus Christ",
  "death-resurrection": "Death and Resurrection of Jesus",
  "early-church": "Apostles and Early Church",
  numbers: "Bible Numbers",
  verses: "Bible Verses",
  "who-said-it": "Who Said It?",
  books: "Books of the Bible",
};

export const DIFFICULTIES: Record<Difficulty, string> = {
  easy: "Easy",
  medium: "Intermediate",
  hard: "Advanced",
};

export const TYPES: Record<QuestionType, string> = {
  mc: "Multiple choice",
  tf: "True or false",
  fib: "Fill in the blank",
  who_said: "Who said it?",
  which_book: "Which book?",
};

export const AGES: Record<AgeGroup, string> = {
  kids: "Children",
  teens: "Teens",
  adults: "Adults",
};

export function agesFor(difficulty: Difficulty): AgeGroup[] {
  if (difficulty === "easy") return ["kids", "teens", "adults"];
  if (difficulty === "medium") return ["teens", "adults"];
  return ["adults"];
}

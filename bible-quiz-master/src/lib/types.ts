export type QuestionType =
  | "mc" // multiple choice
  | "tf" // true or false
  | "fib" // fill in the blank (typed answer)
  | "who_said" // who said it? (multiple choice)
  | "which_book"; // which book is this in? (multiple choice)

export type Difficulty = "easy" | "medium" | "hard";
export type AgeGroup = "kids" | "teens" | "adults";
export type Testament = "OT" | "NT";

/**
 * draft        - failed the automatic KJV check; never shown to users
 * auto_checked - the reference exists and the evidence phrase is in the cited KJV text
 * verified     - a named human reviewer approved it (required for paid products)
 * rejected     - a reviewer rejected it; never shown
 */
export type Status = "draft" | "auto_checked" | "verified" | "rejected";

export interface Question {
  id: string;
  reference: string; // e.g. "Genesis 6:14" or "Genesis 41:51-52"
  book: string;
  chapter: number;
  verseStart: number;
  verseEnd: number;
  testament: Testament;
  type: QuestionType;
  difficulty: Difficulty;
  category: string;
  ages: AgeGroup[];
  question: string;
  answer: string; // display answer
  acceptedAnswers: string[]; // for typed answers
  options: string[]; // shuffled at quiz time; includes the answer for choice questions
  evidence: string[];
  verseText: string; // KJV text of the cited verses
  translation: "KJV";
  status: Status;
  reviewedBy?: string;
  reviewedAt?: string;
  contentHash: string;
}

export interface QuizSettings {
  books: string[]; // empty = all
  testament: "all" | Testament;
  categories: string[]; // empty = all
  difficulties: Difficulty[]; // empty = all
  types: QuestionType[]; // empty = all
  age: "all" | AgeGroup;
  count: number;
  timeLimitMinutes: number; // 0 = untimed
  feedback: "immediate" | "end";
  seed: number;
}

export interface QuizQuestion {
  id: string;
  reference: string;
  type: QuestionType;
  difficulty: Difficulty;
  category: string;
  question: string;
  options: string[]; // shuffled, empty for typed answers
  answer: string;
  acceptedAnswers: string[];
  verseText: string;
  status: Status;
}

export interface Quiz {
  settings: QuizSettings;
  questions: QuizQuestion[];
  available: number; // matching questions in the bank
  shortfall: number; // requested - delivered
}

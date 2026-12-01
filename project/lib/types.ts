// Domain types. Mirrors the planned Prisma schema so the swap is mechanical.

export type CardSource = "AI" | "MANUAL";
export type ReviewResult = "PASS" | "AGAIN";
/** leitner box: 1 = review often, 5 = well known. */
export type Box = 1 | 2 | 3 | 4 | 5;

export interface User {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

export interface Deck {
  id: number;
  ownerId: number;
  /** name unique per user. '::' separates nesting levels */
  name: string;
  subject: string;
  isPublic: boolean;
  /** set only when deck is public. */
  slug: string | null;
  createdAt: string;
}

export interface Card {
  id: number;
  deckId: number;
  question: string;
  answer: string;
  source: CardSource;
  box: Box;
  dueAt: string;
}

export interface Review {
  id: number;
  cardId: number;
  userId: number;
  result: ReviewResult;
  reviewedAt: string;
}

export interface DeckNode {
  label: string;
  path: string;
  deck: Deck | null;
  children: DeckNode[];
}

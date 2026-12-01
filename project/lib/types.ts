export type CardSource = "AI" | "MANUAL";
export type ReviewResult = "PASS" | "AGAIN";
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
  name: string;
  subject: string;
  isPublic: boolean;
  slug: string | null;
  createdAt: string;
}

export type PublicDeck = Omit<Deck, "ownerId">;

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

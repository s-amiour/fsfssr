export type ReviewResult = "PASS" | "AGAIN";
export type Box = 1 | 2 | 3 | 4 | 5;

export interface User {
  id: string;
  username: string;
  passwordHash: string;
  createdAt: string;
}

export type PublicUser = Omit<User, "passwordHash">;

export interface Deck {
  id: number;
  ownerId: string;
  name: string;
  subject: string | null;
  description: string | null;
  isPublic: boolean;
  slug: string | null;
  createdAt: string;
}

export type PublicDeck = Omit<Deck, "ownerId">;

export interface Card {
  id: number;
  deckId: number;
  front: string;
  back: string;
  box: Box;
}

export interface Review {
  id: number;
  cardId: number;
  userId: string;
  sessionId: number | null;
  result: ReviewResult;
  reviewedAt: string;
}

export interface StudySession {
  id: number;
  deckId: number;
  userId: string;
  points: number;
  cardCount: number;
  finishedAt: string;
}

export interface DeckNode {
  label: string;
  path: string;
  deck: Deck | null;
  children: DeckNode[];
}

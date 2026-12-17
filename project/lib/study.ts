import "server-only";
import { getCardsIn, getDecks, getSubtree } from "./decks";
import { conflict, fieldError } from "./http";
import { mutate, nextId, readJson } from "./store";
import type { Deck, Review, StudySession } from "./types";
import type { SessionAnswer } from "./validation";

export interface Score {
  points: number;
  cardCount: number;
}

export function scoreAnswers(cardIds: number[], answers: SessionAnswer[]): Score {
  const expected = new Set(cardIds);
  const seen = new Map<number, { first: SessionAnswer["result"]; passed: boolean }>();

  answers.forEach((answer, i) => {
    if (!expected.has(answer.cardId)) {
      throw conflict(`Card ${answer.cardId} is not in this deck any more. Reload the deck and study again.`);
    }
    const state = seen.get(answer.cardId);
    if (state?.passed) throw fieldError(`answers.${i}`, `Card ${answer.cardId} was answered after it was passed.`);
    if (state) state.passed = answer.result === "PASS";
    else seen.set(answer.cardId, { first: answer.result, passed: answer.result === "PASS" });
  });

  for (const id of expected) {
    const state = seen.get(id);
    if (!state) throw conflict("The deck changed during the session. Reload the deck and study again.");
    if (!state.passed) throw fieldError("answers", `Card ${id} was never passed.`);
  }

  let points = 0;
  for (const state of seen.values()) points += state.first === "PASS" ? 1 : 0.5;
  return { points, cardCount: expected.size };
}

function answeredAt(answer: SessionAnswer, now: Date): string {
  if (!answer.answeredAt) return now.toISOString();
  const time = new Date(answer.answeredAt);
  return time > now ? now.toISOString() : time.toISOString();
}

export async function finishSession(deck: Deck, userId: string, answers: SessionAnswer[]): Promise<StudySession> {
  const cards = await getCardsIn(getSubtree(deck, await getDecks(deck.ownerId)));
  const { points, cardCount } = scoreAnswers(
    cards.map((c) => c.id),
    answers,
  );
  const now = new Date();

  const session = await mutate<StudySession, StudySession>("sessions.json", (sessions) => {
    const row: StudySession = { id: nextId(sessions), deckId: deck.id, userId, points, cardCount, finishedAt: now.toISOString() };
    sessions.push(row);
    return row;
  });
  await mutate<Review, void>("reviews.json", (reviews) => {
    let id = nextId(reviews);
    for (const answer of answers) {
      reviews.push({
        id: id++,
        cardId: answer.cardId,
        userId,
        sessionId: session.id,
        result: answer.result,
        reviewedAt: answeredAt(answer, now),
      });
    }
  });
  return session;
}

export interface DeckStudyStats {
  total: number;
  last: StudySession | null;
  averagePercent: number | null;
}

export async function getDeckStudyStats(deckId: number, userId: string): Promise<DeckStudyStats> {
  const sessions = (await readJson<StudySession[]>("sessions.json")).filter((s) => s.deckId === deckId && s.userId === userId);
  if (sessions.length === 0) return { total: 0, last: null, averagePercent: null };
  const last = sessions.reduce((a, b) => (b.finishedAt > a.finishedAt ? b : a));
  const mean = sessions.reduce((sum, s) => sum + s.points / s.cardCount, 0) / sessions.length;
  return { total: sessions.length, last, averagePercent: Math.round(mean * 100) };
}

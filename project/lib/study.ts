import "server-only";
import { type StudySession as SessionRow } from "@/generated/prisma/client";
import { getCardsIn, getDecks, getSubtree } from "./decks";
import { conflict, fieldError } from "./http";
import { hasCode, prisma } from "./prisma";
import type { Deck, StudySession } from "./types";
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

function answeredAt(answer: SessionAnswer, now: Date): Date {
  if (!answer.answeredAt) return now;
  const time = new Date(answer.answeredAt);
  return time > now ? now : time;
}

// The row has a Date; the API and the pages use an ISO string
function toSession(row: SessionRow): StudySession {
  return { ...row, finishedAt: row.finishedAt.toISOString() };
}

const deckChanged = () => conflict("The deck changed during the session. Reload the deck and study again.");

export async function finishSession(deck: Deck, userId: string, answers: SessionAnswer[]): Promise<StudySession> {
  const cards = await getCardsIn(getSubtree(deck, await getDecks(deck.ownerId)));
  const { points, cardCount } = scoreAnswers(
    cards.map((c) => c.id),
    answers,
  );
  const now = new Date();

  // Each card's counter goes up by its number of answers (AGAIN, AGAIN, PASS adds 3)
  const answersPerCard = new Map<number, number>();
  for (const a of answers) answersPerCard.set(a.cardId, (answersPerCard.get(a.cardId) ?? 0) + 1);

  try {
    // One transaction: the session, its reviews (a nested write) and the counters, or nothing.
    // increment is one UPDATE ... SET "reviewCount" = "reviewCount" + n: two sessions finishing
    // at the same time both count, where a read then a write would lose one.
    const [row] = await prisma.$transaction([
      prisma.studySession.create({
        data: {
          deckId: deck.id,
          userId,
          points,
          cardCount,
          finishedAt: now,
          reviews: {
            create: answers.map((a) => ({ cardId: a.cardId, userId, result: a.result, reviewedAt: answeredAt(a, now) })),
          },
        },
      }),
      ...[...answersPerCard].map(([id, n]) =>
        prisma.card.update({ where: { id }, data: { reviewCount: { increment: n } } }),
      ),
    ]);
    return toSession(row);
  } catch (err) {
    // A card was deleted after the score was computed: P2003 on its review, P2025 on its counter
    if (hasCode(err, "P2003") || hasCode(err, "P2025")) throw deckChanged();
    throw err;
  }
}

export interface DeckStudyStats {
  total: number;
  last: StudySession | null;
  averagePercent: number | null;
}

export async function getDeckStudyStats(deckId: number, userId: string): Promise<DeckStudyStats> {
  const rows = await prisma.studySession.findMany({ where: { deckId, userId } });
  const sessions = rows.map(toSession);
  if (sessions.length === 0) return { total: 0, last: null, averagePercent: null };
  const last = sessions.reduce((a, b) => (b.finishedAt > a.finishedAt ? b : a));
  const mean = sessions.reduce((sum, s) => sum + s.points / s.cardCount, 0) / sessions.length;
  return { total: sessions.length, last, averagePercent: Math.round(mean * 100) };
}

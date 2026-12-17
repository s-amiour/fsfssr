// npm run db:seed: empties the tables, then inserts the sample data.
// Runs outside Next.js, so it creates its own client instead of importing lib/prisma.ts.
import "dotenv/config";
import { readFile } from "node:fs/promises";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type ReviewResult } from "../generated/prisma/client";

const SEED_DIR = "data/seed";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function seed<T>(file: string): Promise<T> {
  return JSON.parse(await readFile(`${SEED_DIR}/${file}`, "utf8"));
}

type SeedUser = { id: string; username: string; passwordHash: string; createdAt: string };
type SeedDeck = {
  id: number;
  ownerId: string;
  name: string;
  subject: string | null;
  description: string | null;
  isPublic: boolean;
  slug: string | null;
  createdAt: string;
};
type SeedCard = { id: number; deckId: number; front: string; back: string; box: number };
type SeedSession = { id: number; deckId: number; userId: string; points: number; cardCount: number; finishedAt: string };
type SeedReview = {
  id: number;
  cardId: number;
  userId: string;
  sessionId: number | null;
  result: ReviewResult;
  reviewedAt: string;
};

// Inserting explicit ids does not move a sequence: without this, the next new deck would get id 1.
// The three-argument setval also works on an empty table: "the next id is MAX + 1".
async function resetSequence(table: "Deck" | "Card" | "StudySession" | "Review") {
  await prisma.$executeRawUnsafe(
    `SELECT setval(pg_get_serial_sequence('"${table}"', 'id'), COALESCE((SELECT MAX(id) FROM "${table}"), 0) + 1, false)`,
  );
}

async function main() {
  const users = await seed<SeedUser[]>("users.json");
  const decks = await seed<SeedDeck[]>("decks.json");
  const cards = await seed<SeedCard[]>("cards.json");
  const sessions = await seed<SeedSession[]>("sessions.json");
  const reviews = await seed<SeedReview[]>("reviews.json");

  // Each card's counter starts at its number of sample reviews
  const reviewCount = new Map<number, number>();
  for (const r of reviews) reviewCount.set(r.cardId, (reviewCount.get(r.cardId) ?? 0) + 1);

  await prisma.$executeRaw`TRUNCATE TABLE "Review", "StudySession", "Card", "Deck", "User" RESTART IDENTITY CASCADE`;
  // Insert in foreign-key order. Deck and card ids are in the URLs (/decks/1), so the seed keeps them.
  await prisma.user.createMany({ data: users });
  await prisma.deck.createMany({ data: decks });
  await prisma.card.createMany({ data: cards.map((c) => ({ ...c, reviewCount: reviewCount.get(c.id) ?? 0 })) });
  await prisma.studySession.createMany({ data: sessions });
  await prisma.review.createMany({ data: reviews });
  for (const table of ["Deck", "Card", "StudySession", "Review"] as const) await resetSequence(table);

  console.log(
    `Seeded ${users.length} users, ${decks.length} decks, ${cards.length} cards, ${sessions.length} sessions, ${reviews.length} reviews`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

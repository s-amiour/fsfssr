// Session 9: PostgreSQL through Prisma replaces the JSON files, with the same functions.
import "server-only";
import { cache } from "react";
import { Prisma, type Review as ReviewRow } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export type Movie = {
  id: number;
  title: string;
  year: number;
  genre: string;
  minutes: number;
};

export type Vote = {
  movieId: number;
  count: number;
};

export type Review = {
  id: number;
  movieId: number;
  author: string;
  rating: number; // 1 to 5
  text: string;
  createdAt: string; // ISO 8601
};

export type ReviewInput = Pick<Review, "author" | "rating" | "text">;

export type VoteResults = {
  votes: Vote[];
  countedAt: string; // ISO 8601
};

// A slow database, to keep the loading states visible: DEMO_LATENCY_MS=0 turns it off
const LATENCY_MS = Number(process.env.DEMO_LATENCY_MS ?? 800);


function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// The row has a Date; the API and the pages use an ISO string
function toReview(row: ReviewRow): Review {
  return { ...row, createdAt: row.createdAt.toISOString() };
}

// P2025: no row matches the where clause. P2003: the movieId points to no movie.
function hasCode(err: unknown, code: "P2025" | "P2003"): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === code;
}


export async function getMovies(): Promise<Movie[]> {
  await wait(LATENCY_MS);
  return prisma.movie.findMany({ orderBy: { id: "asc" } });
}


// cache(): generateMetadata and the page run one query per request, not two
export const getMovie = cache(async (id: number): Promise<Movie | undefined> => {
  await wait(LATENCY_MS);
  return (await prisma.movie.findUnique({ where: { id } })) ?? undefined;
});


export async function getVotes(): Promise<VoteResults> {
  await wait(LATENCY_MS);
  const votes = await prisma.vote.findMany({ orderBy: { movieId: "asc" } });
  return { votes, countedAt: new Date().toISOString() };
}

export async function getReviews(movieId: number): Promise<Review[]> {
  const rows = await prisma.review.findMany({ where: { movieId }, orderBy: { createdAt: "asc" } });
  return rows.map(toReview);
}

// The id comes from the URL, so it is a string: "2" -> 2, "abc" or "2.5" -> null
export function parseId(value: string): number | null {
  return /^[1-9]\d*$/.test(value) ? Number(value) : null;
}


// One more vote for a movie. undefined: no such movie
export async function addVote(movieId: number): Promise<Vote | undefined> {
  try {
    return await prisma.vote.upsert({
      where: { movieId },
      create: { movieId, count: 1 },
      update: { count: { increment: 1 } },
    });
  } catch (err) {
    if (hasCode(err, "P2003")) return undefined;
    throw err;
  }
}


export async function createReview(movieId: number, input: ReviewInput): Promise<Review> {
  return toReview(await prisma.review.create({ data: { movieId, ...input } }));
}

// PUT replaces the author, the rating and the text. undefined: no such review for this movie
export async function updateReview(
  movieId: number,
  reviewId: number,
  input: ReviewInput,
): Promise<Review | undefined> {
  try {
    // movieId in the where: review 3 of movie 2 is not reachable through /movies/5
    return toReview(await prisma.review.update({ where: { id: reviewId, movieId }, data: input }));
  } catch (err) {
    if (hasCode(err, "P2025")) return undefined;
    throw err;
  }
}

export async function deleteReview(movieId: number, reviewId: number): Promise<boolean> {
  const { count } = await prisma.review.deleteMany({ where: { id: reviewId, movieId } });
  return count === 1;
}

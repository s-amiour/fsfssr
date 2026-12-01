// Hand-written validation of the bodies sent to the API.
// No "server-only": a form may reuse it, but the server always checks again.
import type { ReviewInput } from "@/lib/movies";

export type FieldErrors = Record<string, string>;

export type Validation<T> = { ok: true; data: T } | { ok: false; fields: FieldErrors };

// The body comes from any client: unknown until each field is checked
function asObject(body: unknown): Record<string, unknown> {
  return typeof body === "object" && body !== null && !Array.isArray(body)
    ? (body as Record<string, unknown>)
    : {};
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

// POST /api/votes: { "movieId": 2 }
export function validateVoteInput(body: unknown): Validation<{ movieId: number }> {
  const { movieId } = asObject(body);
  if (!isPositiveInteger(movieId)) {
    return { ok: false, fields: { movieId: "A positive whole number, for example 2" } };
  }
  return { ok: true, data: { movieId } };
}

// POST and PUT of a review: { "author": "Sam", "rating": 4, "text": "..." }
export function validateReviewInput(body: unknown): Validation<ReviewInput> {
  const input = asObject(body);
  const fields: FieldErrors = {};

  const author = typeof input.author === "string" ? input.author.trim() : "";
  if (author.length < 2 || author.length > 40) fields.author = "Between 2 and 40 characters";

  const rating = input.rating;
  if (!isPositiveInteger(rating) || rating > 5) fields.rating = "A whole number from 1 to 5";

  const text = typeof input.text === "string" ? input.text.trim() : "";
  if (text.length < 10 || text.length > 500) fields.text = "Between 10 and 500 characters";

  if (Object.keys(fields).length > 0) return { ok: false, fields };
  return { ok: true, data: { author, rating: rating as number, text } };
}

import type { NextRequest } from "next/server";
import { jsonError, readJson, serverError } from "@/lib/http";
import { addVote, getVotes } from "@/lib/movies";
import { validateVoteInput } from "@/lib/validate";

// GET /api/votes: live data. Route Handlers are not cached by default.
export async function GET() {
  try {
    return Response.json(await getVotes());
  } catch (err) {
    return serverError(err);
  }
}

// POST /api/votes with { "movieId": 2 }: one more vote, 201 with the new count
export async function POST(request: NextRequest) {
  const parsed = await readJson(request);
  if (!parsed.ok) return parsed.response;

  const result = validateVoteInput(parsed.body);
  if (!result.ok) return jsonError(422, "Invalid vote", result.fields);

  try {
    const vote = await addVote(result.data.movieId);
    if (!vote) return jsonError(404, "Movie not found");
    // The home page is dynamic (ƒ): nothing to revalidate, it reads the votes on each request
    return Response.json(vote, { status: 201 });
  } catch (err) {
    return serverError(err);
  }
}

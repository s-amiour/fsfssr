import { serverError } from "@/lib/http";
import { getVotes } from "@/lib/movies";

// GET /api/votes: live data. Route Handlers are not cached by default.
export async function GET() {
  try {
    return Response.json(await getVotes());
  } catch (err) {
    return serverError(err);
  }
}

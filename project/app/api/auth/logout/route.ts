import { errorResponse } from "@/lib/http";
import { endSession } from "@/lib/session";

export async function POST() {
  try {
    await endSession();
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}

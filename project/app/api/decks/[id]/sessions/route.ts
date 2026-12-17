import { NextResponse } from "next/server";
import { getOwnedDeck, parseId } from "@/lib/decks";
import { badRequest, errorResponse, notFound, readBody, validate } from "@/lib/http";
import { revalidateDeck } from "@/lib/revalidate";
import { requireApiUser } from "@/lib/session";
import { finishSession } from "@/lib/study";
import { createSessionSchema } from "@/lib/validation";

export async function POST(request: Request, ctx: RouteContext<"/api/decks/[id]/sessions">) {
  try {
    const user = await requireApiUser();
    const { id: rawId } = await ctx.params;
    const id = parseId(rawId);
    if (id === null) throw badRequest("The deck id must be a positive integer.");
    const deck = await getOwnedDeck(id, user.id);
    if (!deck) throw notFound(`Deck ${id} was not found.`);
    const { answers } = validate(createSessionSchema, await readBody(request));
    const session = await finishSession(deck, user.id, answers);
    await revalidateDeck(deck);
    return NextResponse.json({ session }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

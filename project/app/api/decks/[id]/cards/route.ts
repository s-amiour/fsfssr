import { NextResponse } from "next/server";
import { createCard, getOwnedDeck, parseId } from "@/lib/decks";
import { badRequest, errorResponse, notFound, readBody, validate } from "@/lib/http";
import { revalidateDeck } from "@/lib/revalidate";
import { requireApiUser } from "@/lib/session";
import { createCardSchema } from "@/lib/validation";

export async function POST(request: Request, ctx: RouteContext<"/api/decks/[id]/cards">) {
  try {
    const user = await requireApiUser();
    const { id: rawId } = await ctx.params;
    const id = parseId(rawId);
    if (id === null) throw badRequest("The deck id must be a positive integer.");
    const deck = await getOwnedDeck(id, user.id);
    if (!deck) throw notFound(`Deck ${id} was not found.`);
    const input = validate(createCardSchema, await readBody(request));
    const card = await createCard(deck.id, input);
    if (!card) throw notFound(`Deck ${id} was not found.`);
    await revalidateDeck(deck);
    return NextResponse.json({ card }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

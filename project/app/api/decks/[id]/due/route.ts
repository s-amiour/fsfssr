import { NextResponse } from "next/server";
import { getDueCards, getOwnedDeck, parseId, toPublicDeck } from "@/lib/decks";
import { badRequest, errorResponse, notFound } from "@/lib/http";
import { getCurrentUserId } from "@/lib/session";

export async function GET(_request: Request, ctx: RouteContext<"/api/decks/[id]/due">) {
  try {
    const { id: rawId } = await ctx.params;
    const id = parseId(rawId);
    if (id === null) throw badRequest("The deck id must be a positive integer.");
    const deck = await getOwnedDeck(id, getCurrentUserId());
    if (!deck) throw notFound(`Deck ${id} was not found.`);
    const cards = await getDueCards(deck, new Date(), { delay: 600 });
    return NextResponse.json({ deck: toPublicDeck(deck), cards });
  } catch (error) {
    return errorResponse(error);
  }
}

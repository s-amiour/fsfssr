import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { deleteCard, getCard, getOwnedDeck, parseId, updateCard } from "@/lib/decks";
import { badRequest, errorResponse, notFound, readBody, validate } from "@/lib/http";
import { getCurrentUserId } from "@/lib/session";
import type { Deck } from "@/lib/types";
import { updateCardSchema } from "@/lib/validation";

async function findOwnedCard(rawId: string) {
  const id = parseId(rawId);
  if (id === null) throw badRequest("The card id must be a positive integer.");
  const card = await getCard(id);
  const deck = card && (await getOwnedDeck(card.deckId, getCurrentUserId()));
  if (!card || !deck) throw notFound(`Card ${id} was not found.`);
  return { card, deck };
}

function revalidateDeck(deck: Deck) {
  revalidatePath(`/decks/${deck.id}`);
  if (deck.isPublic && deck.slug) revalidatePath(`/explore/${deck.slug}`);
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/cards/[id]">) {
  try {
    const { card, deck } = await findOwnedCard((await ctx.params).id);
    const input = validate(updateCardSchema, await readBody(request));
    const updated = await updateCard(card.id, input);
    if (!updated) throw notFound(`Card ${card.id} was not found.`);
    revalidateDeck(deck);
    return NextResponse.json({ card: updated });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/cards/[id]">) {
  try {
    const { card, deck } = await findOwnedCard((await ctx.params).id);
    if (!(await deleteCard(card.id))) throw notFound(`Card ${card.id} was not found.`);
    revalidateDeck(deck);
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}

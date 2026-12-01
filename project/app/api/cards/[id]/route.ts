import { revalidatePath } from "next/cache";
import { deleteCard, getCard, getOwnedDeck, parseId } from "@/lib/decks";
import { badRequest, errorResponse, notFound } from "@/lib/http";
import { getCurrentUserId } from "@/lib/session";

export async function DELETE(_request: Request, ctx: RouteContext<"/api/cards/[id]">) {
  try {
    const { id: rawId } = await ctx.params;
    const id = parseId(rawId);
    if (id === null) throw badRequest("The card id must be a positive integer.");
    const card = await getCard(id);
    const deck = card && (await getOwnedDeck(card.deckId, getCurrentUserId()));
    if (!card || !deck || !(await deleteCard(card.id))) throw notFound(`Card ${id} was not found.`);
    revalidatePath(`/decks/${deck.id}`);
    if (deck.isPublic && deck.slug) revalidatePath(`/explore/${deck.slug}`);
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}

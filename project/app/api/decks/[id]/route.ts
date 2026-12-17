import { NextResponse } from "next/server";
import { deleteDeck, parseId, toPublicDeck, updateDeck } from "@/lib/decks";
import { badRequest, errorResponse, notFound, readBody, validate } from "@/lib/http";
import { revalidateDecks } from "@/lib/revalidate";
import { requireApiUser } from "@/lib/session";
import { updateDeckSchema } from "@/lib/validation";

function deckId(rawId: string): number {
  const id = parseId(rawId);
  if (id === null) throw badRequest("The deck id must be a positive integer.");
  return id;
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/decks/[id]">) {
  try {
    const user = await requireApiUser();
    const id = deckId((await ctx.params).id);
    const input = validate(updateDeckSchema, await readBody(request));
    const change = await updateDeck(id, user.id, input);
    if (!change) throw notFound(`Deck ${id} was not found.`);
    await revalidateDecks([change.deck, ...change.renamed], { publicChanged: input.isPublic !== undefined });
    return NextResponse.json({ deck: toPublicDeck(change.deck) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/decks/[id]">) {
  try {
    const user = await requireApiUser();
    const id = deckId((await ctx.params).id);
    const removed = await deleteDeck(id, user.id);
    if (removed.length === 0) throw notFound(`Deck ${id} was not found.`);
    await revalidateDecks(removed);
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}

import "server-only";
import { revalidatePath } from "next/cache";
import { getAncestors, getDecks } from "./decks";
import type { Deck } from "./types";

export async function revalidateDeck(deck: Deck): Promise<void> {
  const ancestors = getAncestors(deck, await getDecks(deck.ownerId));
  for (const d of [deck, ...ancestors]) {
    revalidatePath(`/decks/${d.id}`);
    if (d.isPublic && d.slug) revalidatePath(`/explore/${d.slug}`);
  }
}

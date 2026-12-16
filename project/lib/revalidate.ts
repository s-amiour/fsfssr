import "server-only";
import { revalidatePath } from "next/cache";
import { getAncestors, getDecks } from "./decks";
import type { Deck } from "./types";

function revalidateDeckPages(decks: Deck[]): void {
  for (const d of decks) {
    revalidatePath(`/decks/${d.id}`);
    if (d.slug) revalidatePath(`/explore/${d.slug}`);
  }
}

export async function revalidateDeck(deck: Deck): Promise<void> {
  const ancestors = getAncestors(deck, await getDecks(deck.ownerId));
  revalidateDeckPages([deck, ...ancestors]);
  if ([deck, ...ancestors].some((d) => d.isPublic)) revalidatePath("/explore");
}

export async function revalidateDecks(decks: Deck[], { publicChanged = false } = {}): Promise<void> {
  if (decks.length === 0) return;
  const ancestors = getAncestors(decks[0], await getDecks(decks[0].ownerId));
  revalidateDeckPages([...decks, ...ancestors]);
  revalidatePath("/");
  if (publicChanged || [...decks, ...ancestors].some((d) => d.isPublic)) revalidatePath("/explore");
}

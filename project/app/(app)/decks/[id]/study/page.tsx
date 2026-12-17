import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { StudySession } from "@/components/study-session";
import { getCardsIn, getDecks, getOwnedDeck, getSubtree, parseId } from "@/lib/decks";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

async function findDeck(rawId: string) {
  const user = await requireUser();
  const id = parseId(rawId);
  return id === null ? null : getOwnedDeck(id, user.id);
}

export async function generateMetadata({ params }: PageProps<"/decks/[id]/study">): Promise<Metadata> {
  const { id } = await params;
  const deck = await findDeck(id);
  return { title: deck ? `Study ${deck.name}` : "Deck not found" };
}

export default async function StudyPage({ params }: PageProps<"/decks/[id]/study">) {
  const { id } = await params;
  const deck = await findDeck(id);
  if (!deck) notFound();

  const cards = await getCardsIn(getSubtree(deck, await getDecks(deck.ownerId)));
  if (cards.length === 0) redirect(`/decks/${deck.id}`);

  return (
    <StudySession
      deckId={deck.id}
      deckName={deck.name}
      cards={cards.map(({ id, front, back }) => ({ id, front, back }))}
    />
  );
}

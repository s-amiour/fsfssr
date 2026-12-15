import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddCardForm } from "@/components/add-card-form";
import { DeleteCardButton } from "@/components/delete-card-button";
import { EditCardButton } from "@/components/edit-card-button";
import { getCardsIn, getDecks, getOwnedDeck, getSubtree, parseId, relativeName } from "@/lib/decks";
import { getCurrentUserId } from "@/lib/session";

export const dynamic = "force-dynamic";

async function findDeck(rawId: string, delay = 0) {
  const id = parseId(rawId);
  return id === null ? null : getOwnedDeck(id, getCurrentUserId(), { delay });
}

export async function generateMetadata({ params }: PageProps<"/decks/[id]">): Promise<Metadata> {
  const { id } = await params;
  const deck = await findDeck(id);
  return { title: deck ? deck.name : "Deck not found" };
}

export default async function DeckPage({ params }: PageProps<"/decks/[id]">) {
  const { id } = await params;
  const deck = await findDeck(id, 1200);
  if (!deck) notFound();

  const subtree = getSubtree(deck, await getDecks(getCurrentUserId()));
  const nested = subtree.slice(1);
  const cards = await getCardsIn(subtree);
  const sourceOf = new Map(subtree.map((d) => [d.id, relativeName(deck, d)]));
  const ownCount = cards.filter((c) => c.deckId === deck.id).length;

  return (
    <article className="mx-auto w-full max-w-5xl px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight break-words">{deck.name}</h1>
          <p className="mt-1 text-sm text-foreground/60">
            {cards.length} {cards.length === 1 ? "card" : "cards"}
            {nested.length > 0 && ` (${ownCount} in this deck)`} · {deck.isPublic ? "Public" : "Private"}
          </p>
        </div>
        <div className="flex gap-2">
          {deck.isPublic && deck.slug && (
            <Link
              href={`/explore/${deck.slug}`}
              className="rounded-md border border-foreground/15 px-3 py-1.5 text-sm hover:border-foreground/40"
            >
              Public page
            </Link>
          )}
          <button
            type="button"
            disabled
            title="Study mode is coming soon"
            className="rounded-md bg-foreground px-3 py-1.5 text-sm font-medium text-background disabled:cursor-not-allowed disabled:opacity-50"
          >
            Study now
          </button>
        </div>
      </div>

      {nested.length > 0 && (
        <section className="mt-6">
          <h2 className="text-sm font-medium">Nested decks</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {nested.map((d) => (
              <li key={d.id}>
                <Link
                  href={`/decks/${d.id}`}
                  className="block rounded-md border border-foreground/10 px-3 py-1.5 text-sm hover:border-foreground/30"
                >
                  {relativeName(deck, d)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-6">
        <h2 className="text-sm font-medium">Cards</h2>
        {cards.length > 0 ? (
          <ol className="mt-2 space-y-3">
            {cards.map((card) => (
              <li key={card.id} className="rounded-lg border border-foreground/10 p-4">
                <div className="flex items-start justify-between gap-4">
                  <p className="font-medium whitespace-pre-wrap">{card.front}</p>
                  <div className="flex shrink-0 items-center gap-3">
                    <EditCardButton key={`${card.front}|${card.back}`} card={card} />
                    <DeleteCardButton cardId={card.id} />
                    <span className="rounded-full border border-foreground/15 px-2 text-xs text-foreground/60">Box {card.box}</span>
                  </div>
                </div>
                {card.deckId !== deck.id && (
                  <Link href={`/decks/${card.deckId}`} className="mt-1 block text-xs text-foreground/50 hover:underline">
                    {sourceOf.get(card.deckId)}
                  </Link>
                )}
                <p className="mt-2 text-sm whitespace-pre-wrap text-foreground/70">{card.back}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-2 text-sm text-foreground/60">This deck has no cards yet.</p>
        )}
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-medium">Add a card</h2>
        <AddCardForm deckId={deck.id} />
      </section>
    </article>
  );
}

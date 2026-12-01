import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddCardForm } from "@/components/add-card-form";
import { DeleteCardButton } from "@/components/delete-card-button";
import { DueCards } from "@/components/due-cards";
import { getCards, getDecks, getOwnedDeck, isNestedIn, parseId, SEPARATOR } from "@/lib/decks";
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

  const [cards, decks] = await Promise.all([getCards(deck.id), getDecks(getCurrentUserId())]);
  const nested = decks.filter((d) => isNestedIn(deck, d));
  const segments = deck.name.split(SEPARATOR);

  return (
    <article className="mx-auto w-full max-w-5xl px-4 py-8">
      <nav aria-label="Breadcrumb" className="text-sm text-foreground/60">
        <Link href="/" className="hover:text-foreground">
          My decks
        </Link>
        {segments.slice(0, -1).map((segment, i) => (
          <span key={i}> / {segment}</span>
        ))}
      </nav>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{segments.at(-1)}</h1>
          <p className="mt-1 text-sm text-foreground/60">
            {deck.subject} · {cards.length} cards · {deck.isPublic ? "Public" : "Private"}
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

      <DueCards key={cards.map((c) => c.id).join(",")} deckId={deck.id} />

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
                  {d.name.slice(deck.name.length + SEPARATOR.length)}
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
                  <p className="font-medium">{card.question}</p>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="rounded-full border border-foreground/15 px-2 text-xs text-foreground/60">
                      Box {card.box} · {card.source === "AI" ? "AI" : "Manual"}
                    </span>
                    <DeleteCardButton cardId={card.id} />
                  </div>
                </div>
                <p className="mt-2 text-sm text-foreground/70">{card.answer}</p>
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

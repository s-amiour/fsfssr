import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddCardForm } from "@/components/add-card-form";
import { BackLink } from "@/components/back-link";
import { DeckHeader } from "@/components/deck-header";
import { DeleteDeckButton } from "@/components/delete-deck-button";
import { DeleteCardButton } from "@/components/delete-card-button";
import { EditCardButton } from "@/components/edit-card-button";
import { LocalDateTime } from "@/components/local-date-time";
import { PublishDeckButton } from "@/components/publish-deck-button";
import { getCardsIn, getDecks, getOwnedDeck, getSubtree, getVisibleSubtree, parseId, relativeName } from "@/lib/decks";
import { formatGrade } from "@/lib/grade";
import { requireUser } from "@/lib/session";
import { getDeckStudyStats } from "@/lib/study";

export const dynamic = "force-dynamic";

async function findDeck(rawId: string, delay = 0) {
  const user = await requireUser();
  const id = parseId(rawId);
  return id === null ? null : getOwnedDeck(id, user.id, { delay });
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

  const decks = await getDecks(deck.ownerId);
  const subtree = getSubtree(deck, decks);
  const nested = subtree.slice(1);
  const cards = await getCardsIn(subtree);
  const visibleIds = new Set(getVisibleSubtree({ ...deck, isPublic: true }, decks).map((d) => d.id));
  const publicCount = cards.filter((c) => visibleIds.has(c.deckId)).length;
  const onExplore = deck.isPublic && Boolean(deck.slug) && publicCount > 0;
  const sourceOf = new Map(subtree.map((d) => [d.id, relativeName(deck, d)]));
  const ownCount = cards.filter((c) => c.deckId === deck.id).length;
  const stats = await getDeckStudyStats(deck.id, deck.ownerId);

  return (
    <article className="mx-auto w-full max-w-5xl px-4 py-8">
      <div className="relative">
        <div className="absolute top-0 left-0">
          <BackLink href="/" label="Back to my decks" />
        </div>
        <div className="px-12">
          <DeckHeader deck={{ id: deck.id, name: deck.name, subject: deck.subject, description: deck.description }} />
        </div>
      </div>

      <p className="mt-3 text-center text-sm text-foreground/60">
        {cards.length} {cards.length === 1 ? "card" : "cards"}
        {nested.length > 0 && ` (${ownCount} in this deck)`} · {deck.isPublic ? (onExplore ? "Public" : "Public, hidden from Explore until it has a card") : "Private"}
      </p>

      {stats.last ? (
        <dl className="mx-auto mt-4 grid w-fit grid-cols-[auto_auto] gap-x-6 gap-y-1 font-mono text-sm">
          <dt className="text-foreground/60">Total:</dt>
          <dd className="tabular-nums">{stats.total}</dd>
          <dt className="text-foreground/60">Last Taken:</dt>
          <dd>
            <LocalDateTime iso={stats.last.finishedAt} dateOnly />
          </dd>
          <dt className="text-foreground/60">Last Grade:</dt>
          <dd className="tabular-nums">{formatGrade(stats.last.points, stats.last.cardCount)}</dd>
          <dt className="text-foreground/60">Average:</dt>
          <dd className="tabular-nums">{stats.averagePercent}%</dd>
        </dl>
      ) : (
        <p className="mt-4 text-center text-sm text-foreground/60">Not studied yet</p>
      )}

      <div className="mt-4 flex justify-center">
        {cards.length > 0 ? (
          <Link
            href={`/decks/${deck.id}/study`}
            className="rounded-md bg-foreground px-5 py-2 text-sm font-medium text-background hover:opacity-90"
          >
            Study
          </Link>
        ) : (
          <button
            type="button"
            disabled
            title="Add a card to study this deck"
            className="rounded-md bg-foreground px-5 py-2 text-sm font-medium text-background disabled:cursor-not-allowed disabled:opacity-50"
          >
            Study
          </button>
        )}
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <PublishDeckButton deckId={deck.id} isPublic={deck.isPublic} canPublish={publicCount > 0} />
        {onExplore && (
          <Link
            href={`/explore/${deck.slug}`}
            className="rounded-md border border-foreground/15 px-3 py-1.5 text-sm hover:border-foreground/40"
          >
            Public page
          </Link>
        )}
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
              <li key={card.id} className="flex items-start gap-2">
                <details className="min-w-0 flex-1 rounded-lg border border-foreground/10 open:border-foreground/30">
                  <summary className="block cursor-pointer list-none p-4">
                    <div className="flex items-start justify-between gap-4">
                      <p className="font-medium break-words whitespace-pre-wrap">{card.front}</p>
                      <span className="shrink-0 rounded-full border border-foreground/15 px-2 text-xs text-foreground/60">Box {card.box}</span>
                    </div>
                    {card.deckId !== deck.id && (
                      <Link href={`/decks/${card.deckId}`} className="mt-1 block text-xs text-foreground/50 hover:underline">
                        {sourceOf.get(card.deckId)}
                      </Link>
                    )}
                  </summary>
                  <p className="mx-4 mb-4 border-t border-foreground/10 pt-3 text-sm break-words whitespace-pre-wrap text-foreground/70">
                    {card.back}
                  </p>
                </details>
                <div className="flex shrink-0 items-center gap-1 pt-2">
                  <EditCardButton key={`${card.front}|${card.back}`} card={card} />
                  <DeleteCardButton cardId={card.id} />
                </div>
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

      <section className="mt-10 border-t border-foreground/10 pt-6">
        <DeleteDeckButton deckId={deck.id} nestedCount={nested.length} cardCount={cards.length} />
      </section>
    </article>
  );
}

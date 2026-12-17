import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { getPublishedDeck, getPublishedDecks, relativeName } from "@/lib/decks";

export const revalidate = 600;

export async function generateStaticParams() {
  const decks = await getPublishedDecks();
  return decks.flatMap(({ deck }) => (deck.slug ? [{ slug: deck.slug }] : []));
}

export async function generateMetadata({ params }: PageProps<"/explore/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const published = await getPublishedDeck(slug);
  if (!published) return { title: "Deck not found" };
  const { deck } = published;
  return { title: deck.name, description: deck.description ?? `${deck.name}: a public flashcard deck on Recall.` };
}

export default async function PublicDeckPage({ params }: PageProps<"/explore/[slug]">) {
  const { slug } = await params;
  const published = await getPublishedDeck(slug);
  if (!published) notFound();

  const { deck, subtree, cards } = published;
  const sourceOf = new Map(subtree.map((d) => [d.id, relativeName(deck, d)]));

  return (
    <article>
      <BackLink href="/explore" label="Back to public decks" />
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight break-words">{deck.name}</h1>
          <p className="mt-2 text-sm text-foreground/60">
            {deck.subject && `${deck.subject} · `}
            {cards.length} {cards.length === 1 ? "card" : "cards"}
          </p>
        </div>
        <button
          type="button"
          disabled
          title="Available once accounts are added"
          className="rounded-md bg-foreground px-3 py-1.5 text-sm font-medium text-background disabled:cursor-not-allowed disabled:opacity-50"
        >
          Copy to my decks
        </button>
      </div>
      {deck.description && (
        <p className="mt-4 max-w-3xl text-sm break-words whitespace-pre-wrap text-foreground/70">{deck.description}</p>
      )}

      <section className="mt-8">
        <h2 className="text-sm font-medium">Cards</h2>
        <ol className="mt-2 space-y-3">
          {cards.map((card) => (
            <li key={card.id}>
              <details className="group rounded-lg border border-foreground/10 open:border-foreground/30">
                <summary className="block cursor-pointer list-none p-4">
                  <p className="font-medium break-words whitespace-pre-wrap">{card.front}</p>
                  {card.deckId !== deck.id && <p className="mt-1 text-xs text-foreground/50">{sourceOf.get(card.deckId)}</p>}
                </summary>
                <p className="mx-4 mb-4 border-t border-foreground/10 pt-3 text-sm break-words whitespace-pre-wrap text-foreground/70">
                  {card.back}
                </p>
              </details>
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}

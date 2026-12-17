import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedDecks, SEPARATOR } from "@/lib/decks";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Explore",
};

const cardCount = (n: number) => `${n} ${n === 1 ? "card" : "cards"}`;

export default async function ExplorePage() {
  const decks = await getPublishedDecks();

  return (
    <section>
      <h1 className="text-2xl font-semibold tracking-tight">Public decks</h1>
      <p className="mt-1 text-sm text-foreground/60">Borrow (or steal, if you will) some interesting decks made by other users!</p>
      {decks.length > 0 ? (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {decks.map(({ deck, cards }) => (
            <li key={deck.id}>
              <Link
                href={`/explore/${deck.slug}`}
                title={deck.name}
                className="block h-full rounded-lg border border-foreground/10 p-4 transition-colors hover:border-foreground/30"
              >
                <p className="font-medium break-words">{deck.name.split(SEPARATOR).at(-1)}</p>
                <p className="mt-1 text-sm text-foreground/60">
                  {deck.subject && `${deck.subject} · `}
                  {cardCount(cards.length)}
                </p>
                {deck.description && (
                  <p className="mt-3 line-clamp-3 text-sm break-words text-foreground/70">{deck.description}</p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-sm text-foreground/60">No public decks yet.</p>
      )}
    </section>
  );
}

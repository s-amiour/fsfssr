import type { Metadata } from "next";
import Link from "next/link";
import { getCardCounts, getPublicDecks } from "@/lib/decks";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Explore",
};

export default async function ExplorePage() {
  const [decks, counts] = await Promise.all([getPublicDecks(), getCardCounts()]);

  return (
    <section>
      <h1 className="text-2xl font-semibold tracking-tight">Public decks</h1>
      {decks.length > 0 ? (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {decks.map((deck) => (
            <li key={deck.id}>
              <Link
                href={`/explore/${deck.slug}`}
                className="block rounded-lg border border-foreground/10 p-4 transition-colors hover:border-foreground/30"
              >
                <p className="font-medium">{deck.name}</p>
                <p className="mt-1 text-sm text-foreground/60">
                  {deck.subject} · {counts.get(deck.id) ?? 0} cards
                </p>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-foreground/60">No public decks yet.</p>
      )}
    </section>
  );
}

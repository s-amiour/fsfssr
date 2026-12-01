import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCards, getPublicDeckBySlug, getPublicDecks } from "@/lib/decks";

export const revalidate = 600;
export const dynamicParams = false;

export async function generateStaticParams() {
  const decks = await getPublicDecks();
  return decks.flatMap((deck) => (deck.slug ? [{ slug: deck.slug }] : []));
}

export async function generateMetadata({ params }: PageProps<"/explore/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const deck = await getPublicDeckBySlug(slug);
  if (!deck) return { title: "Deck not found" };
  return { title: deck.name, description: `${deck.subject} flashcard deck on Recall.` };
}

export default async function PublicDeckPage({ params }: PageProps<"/explore/[slug]">) {
  const { slug } = await params;
  const deck = await getPublicDeckBySlug(slug);
  if (!deck) notFound();

  const cards = await getCards(deck.id);

  return (
    <article>
      <Link href="/explore" className="text-sm text-foreground/60 hover:text-foreground">
        ← All public decks
      </Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{deck.name}</h1>
          <p className="mt-1 text-sm text-foreground/60">
            {deck.subject} · {cards.length} cards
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

      <ol className="mt-6 space-y-3">
        {cards.map((card) => (
          <li key={card.id} className="rounded-lg border border-foreground/10 p-4">
            <p className="font-medium">{card.question}</p>
            <p className="mt-2 text-sm text-foreground/70">{card.answer}</p>
          </li>
        ))}
      </ol>
    </article>
  );
}

import "server-only";
import { unprocessable } from "./http";
import { mutate, nextId, readJson, type ReadOptions } from "./store";
import type { Card, Deck, DeckNode, PublicDeck, Review } from "./types";
import { SEPARATOR, type CreateCardInput, type CreateDeckInput } from "./validation";

export { SEPARATOR };
export type { ReadOptions };

const byName = (a: Deck, b: Deck) => a.name.localeCompare(b.name);

export function toPublicDeck(deck: Deck): PublicDeck {
  const { id, name, subject, isPublic, slug, createdAt } = deck;
  return { id, name, subject, isPublic, slug, createdAt };
}

export async function getDecks(userId: number, options?: ReadOptions): Promise<Deck[]> {
  const decks = await readJson<Deck[]>("decks.json", options);
  return decks.filter((d) => d.ownerId === userId).sort(byName);
}

export async function getDeck(id: number, options?: ReadOptions): Promise<Deck | null> {
  const decks = await readJson<Deck[]>("decks.json", options);
  return decks.find((d) => d.id === id) ?? null;
}

export async function getOwnedDeck(id: number, userId: number, options?: ReadOptions): Promise<Deck | null> {
  const deck = await getDeck(id, options);
  return deck && deck.ownerId === userId ? deck : null;
}

export async function getPublicDecks(options?: ReadOptions): Promise<Deck[]> {
  const decks = await readJson<Deck[]>("decks.json", options);
  return decks.filter((d) => d.isPublic).sort(byName);
}

export async function getPublicDeckBySlug(slug: string, options?: ReadOptions): Promise<Deck | null> {
  const decks = await readJson<Deck[]>("decks.json", options);
  return decks.find((d) => d.isPublic && d.slug === slug) ?? null;
}

export async function getCards(deckId: number, options?: ReadOptions): Promise<Card[]> {
  const cards = await readJson<Card[]>("cards.json", options);
  return cards.filter((c) => c.deckId === deckId);
}

export const isNestedIn = (parent: Deck, deck: Deck) => deck.name.startsWith(`${parent.name}${SEPARATOR}`);

export async function getDueCards(deck: Deck, now = new Date(), options?: ReadOptions): Promise<Card[]> {
  const [decks, cards] = await Promise.all([getDecks(deck.ownerId, options), readJson<Card[]>("cards.json")]);
  const deckIds = new Set([deck.id, ...decks.filter((d) => isNestedIn(deck, d)).map((d) => d.id)]);
  return cards
    .filter((c) => deckIds.has(c.deckId) && new Date(c.dueAt) <= now)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
}

export function parseId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function buildTree(decks: Deck[]): DeckNode[] {
  const roots: DeckNode[] = [];
  const nodes = new Map<string, DeckNode>();

  for (const deck of decks) {
    const segments = deck.name.split(SEPARATOR).map((s) => s.trim()).filter(Boolean);
    let siblings = roots;
    let current = "";

    for (const label of segments) {
      current = current ? `${current}${SEPARATOR}${label}` : label;
      let node = nodes.get(current);
      if (!node) {
        node = { label, path: current, deck: null, children: [] };
        nodes.set(current, node);
        siblings.push(node);
      }
      siblings = node.children;
    }

    const leaf = nodes.get(current);
    if (leaf) leaf.deck = deck;
  }

  const sort = (list: DeckNode[]) => {
    list.sort((a, b) => a.label.localeCompare(b.label));
    list.forEach((n) => sort(n.children));
  };
  sort(roots);
  return roots;
}

export async function getCardCounts(options?: ReadOptions): Promise<Map<number, number>> {
  const cards = await readJson<Card[]>("cards.json", options);
  const counts = new Map<number, number>();
  for (const card of cards) counts.set(card.deckId, (counts.get(card.deckId) ?? 0) + 1);
  return counts;
}

function slugify(name: string): string {
  return (
    name
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "deck"
  );
}

function uniqueSlug(name: string, decks: Deck[]): string {
  const base = slugify(name);
  const taken = new Set(decks.map((d) => d.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

export function createDeck(userId: number, input: CreateDeckInput): Promise<Deck> {
  return mutate<Deck, Deck>("decks.json", (decks) => {
    const lower = input.name.toLowerCase();
    if (decks.some((d) => d.ownerId === userId && d.name.toLowerCase() === lower)) {
      throw unprocessable("The request body is invalid.", [
        { field: "name", message: "You already have a deck with this name." },
      ]);
    }
    const deck: Deck = {
      id: nextId(decks),
      ownerId: userId,
      name: input.name,
      subject: input.subject,
      isPublic: input.isPublic,
      slug: input.isPublic ? uniqueSlug(input.name, decks) : null,
      createdAt: new Date().toISOString(),
    };
    decks.push(deck);
    return deck;
  });
}

export function createCard(deckId: number, input: CreateCardInput): Promise<Card> {
  return mutate<Card, Card>("cards.json", (cards) => {
    const card: Card = {
      id: nextId(cards),
      deckId,
      question: input.question,
      answer: input.answer,
      source: "MANUAL",
      box: 1,
      dueAt: new Date().toISOString(),
    };
    cards.push(card);
    return card;
  });
}

export async function getCard(id: number): Promise<Card | null> {
  const cards = await readJson<Card[]>("cards.json");
  return cards.find((c) => c.id === id) ?? null;
}

export async function deleteCard(id: number): Promise<boolean> {
  const deleted = await mutate<Card, boolean>("cards.json", (cards) => {
    const index = cards.findIndex((c) => c.id === id);
    if (index === -1) return false;
    cards.splice(index, 1);
    return true;
  });
  if (deleted) {
    await mutate<Review, void>("reviews.json", (reviews) => {
      const kept = reviews.filter((r) => r.cardId !== id);
      reviews.splice(0, reviews.length, ...kept);
    });
  }
  return deleted;
}

import "server-only";
import { unprocessable } from "./http";
import { mutate, nextId, readJson, type ReadOptions } from "./store";
import type { Card, Deck, DeckNode, PublicDeck, Review } from "./types";
import {
  SEPARATOR,
  type CreateCardInput,
  type CreateDeckInput,
  type UpdateCardInput,
  type UpdateDeckInput,
} from "./validation";

export { SEPARATOR };
export type { ReadOptions };

const byName = (a: Deck, b: Deck) => a.name.localeCompare(b.name);

export function toPublicDeck(deck: Deck): PublicDeck {
  const { id, name, subject, description, isPublic, slug, createdAt } = deck;
  return { id, name, subject, description, isPublic, slug, createdAt };
}

export async function getDecks(userId: string, options?: ReadOptions): Promise<Deck[]> {
  const decks = await readJson<Deck[]>("decks.json", options);
  return decks.filter((d) => d.ownerId === userId).sort(byName);
}

export async function getDeck(id: number, options?: ReadOptions): Promise<Deck | null> {
  const decks = await readJson<Deck[]>("decks.json", options);
  return decks.find((d) => d.id === id) ?? null;
}

export async function getOwnedDeck(id: number, userId: string, options?: ReadOptions): Promise<Deck | null> {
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

export function getSubtree(deck: Deck, decks: Deck[]): Deck[] {
  return [deck, ...decks.filter((d) => d.ownerId === deck.ownerId && isNestedIn(deck, d))];
}

export function getAncestors(deck: Deck, decks: Deck[]): Deck[] {
  return decks.filter((d) => d.ownerId === deck.ownerId && isNestedIn(d, deck));
}

export async function getCardsIn(decks: Deck[], options?: ReadOptions): Promise<Card[]> {
  const ids = new Set(decks.map((d) => d.id));
  const cards = await readJson<Card[]>("cards.json", options);
  return cards.filter((c) => ids.has(c.deckId));
}

export function relativeName(parent: Deck, deck: Deck): string {
  return deck.id === parent.id ? deck.name : deck.name.slice(parent.name.length + SEPARATOR.length);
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

export function createDeck(userId: string, input: CreateDeckInput): Promise<Deck> {
  return mutate<Deck, Deck>("decks.json", (decks) => {
    const owned = (name: string) => {
      const lower = name.toLowerCase();
      return decks.find((d) => d.ownerId === userId && d.name.toLowerCase() === lower);
    };
    const createdAt = new Date().toISOString();
    const segments = input.name.split(SEPARATOR);
    let path = "";

    for (const segment of segments.slice(0, -1)) {
      path = path ? `${path}${SEPARATOR}${segment}` : segment;
      const ancestor = owned(path);
      if (ancestor) {
        path = ancestor.name;
        continue;
      }
      decks.push({
        id: nextId(decks),
        ownerId: userId,
        name: path,
        subject: null,
        description: null,
        isPublic: false,
        slug: null,
        createdAt,
      });
    }

    const name = path ? `${path}${SEPARATOR}${segments[segments.length - 1]}` : input.name;
    if (owned(name)) {
      throw unprocessable("The request body is invalid.", [
        { field: "name", message: "You already have a deck with this name." },
      ]);
    }
    const deck: Deck = {
      id: nextId(decks),
      ownerId: userId,
      name,
      subject: input.subject,
      description: input.description,
      isPublic: input.isPublic,
      slug: input.isPublic ? uniqueSlug(name, decks) : null,
      createdAt,
    };
    decks.push(deck);
    return deck;
  });
}

const parentPath = (name: string) => name.split(SEPARATOR).slice(0, -1).join(SEPARATOR);

export interface DeckChange {
  deck: Deck;
  renamed: Deck[];
}

export function updateDeck(id: number, userId: string, input: UpdateDeckInput): Promise<DeckChange | null> {
  return mutate<Deck, DeckChange | null>("decks.json", (decks) => {
    const deck = decks.find((d) => d.id === id && d.ownerId === userId);
    if (!deck) return null;
    const renamed: Deck[] = [];

    if (input.name !== undefined && input.name !== deck.name) {
      const invalid = (message: string) => unprocessable("The request body is invalid.", [{ field: "name", message }]);
      if (parentPath(input.name).toLowerCase() !== parentPath(deck.name).toLowerCase()) {
        throw invalid("Only the last part of the name can change; moving a deck to another parent is not supported.");
      }
      const subtree = getSubtree(deck, decks);
      const inSubtree = new Set(subtree.map((d) => d.id));
      const taken = new Set(decks.filter((d) => d.ownerId === userId && !inSubtree.has(d.id)).map((d) => d.name.toLowerCase()));
      const parent = parentPath(deck.name);
      const leaf = input.name.split(SEPARATOR).at(-1);
      const newName = parent ? `${parent}${SEPARATOR}${leaf}` : `${leaf}`;
      const nextNames = subtree.map((d) => (d.id === deck.id ? newName : `${newName}${d.name.slice(deck.name.length)}`));
      if (nextNames.some((n) => taken.has(n.toLowerCase()))) throw invalid("You already have a deck with this name.");
      subtree.forEach((d, i) => {
        d.name = nextNames[i];
        if (d.id !== deck.id) renamed.push({ ...d });
      });
    }
    if (input.subject !== undefined) deck.subject = input.subject;
    if (input.description !== undefined) deck.description = input.description;
    return { deck: { ...deck }, renamed };
  });
}

export async function deleteDeck(id: number, userId: string): Promise<Deck[]> {
  const removed = await mutate<Deck, Deck[]>("decks.json", (decks) => {
    const deck = decks.find((d) => d.id === id && d.ownerId === userId);
    if (!deck) return [];
    const subtree = getSubtree(deck, decks);
    const ids = new Set(subtree.map((d) => d.id));
    const kept = decks.filter((d) => !ids.has(d.id));
    decks.splice(0, decks.length, ...kept);
    return subtree;
  });
  if (removed.length === 0) return removed;

  const deckIds = new Set(removed.map((d) => d.id));
  const cardIds = await mutate<Card, Set<number>>("cards.json", (cards) => {
    const gone = new Set(cards.filter((c) => deckIds.has(c.deckId)).map((c) => c.id));
    const kept = cards.filter((c) => !gone.has(c.id));
    cards.splice(0, cards.length, ...kept);
    return gone;
  });
  await mutate<Review, void>("reviews.json", (reviews) => {
    const kept = reviews.filter((r) => !cardIds.has(r.cardId));
    reviews.splice(0, reviews.length, ...kept);
  });
  return removed;
}

export function createCard(deckId: number, input: CreateCardInput): Promise<Card> {
  return mutate<Card, Card>("cards.json", (cards) => {
    const card: Card = {
      id: nextId(cards),
      deckId,
      front: input.front,
      back: input.back,
      box: 1,
    };
    cards.push(card);
    return card;
  });
}

export async function getCard(id: number): Promise<Card | null> {
  const cards = await readJson<Card[]>("cards.json");
  return cards.find((c) => c.id === id) ?? null;
}

export function updateCard(id: number, input: UpdateCardInput): Promise<Card | null> {
  return mutate<Card, Card | null>("cards.json", (cards) => {
    const card = cards.find((c) => c.id === id);
    if (!card) return null;
    if (input.front !== undefined) card.front = input.front;
    if (input.back !== undefined) card.back = input.back;
    return { ...card };
  });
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

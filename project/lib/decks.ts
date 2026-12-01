import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Card, Deck, DeckNode } from "./types";

// JSON data layer for now. Prisma m3

const DATA_DIR = path.join(process.cwd(), "data");
export const SEPARATOR = "::";

export interface ReadOptions {
  /** simulated latency in ms, to see loading.tsx / Suspense in action */
  delay?: number;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function readJson<T>(file: string, { delay = 0 }: ReadOptions = {}): Promise<T> {
  if (delay > 0) await sleep(delay);
  const raw = await readFile(path.join(DATA_DIR, file), "utf8");
  return JSON.parse(raw) as T;
}

const byName = (a: Deck, b: Deck) => a.name.localeCompare(b.name);

export async function getDecks(userId: number, options?: ReadOptions): Promise<Deck[]> {
  const decks = await readJson<Deck[]>("decks.json", options);
  return decks.filter((d) => d.ownerId === userId).sort(byName);
}

export async function getDeck(id: number, options?: ReadOptions): Promise<Deck | null> {
  const decks = await readJson<Deck[]>("decks.json", options);
  return decks.find((d) => d.id === id) ?? null;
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

/** parses route param into a positive integer id, or null (then call notFound()). */
export function parseId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

/**
 * builds the nested deck tree from "::" names
 * "A::B" without an "A" deck creates an implicit parent node (deck: null)
 * siblings are sorted alphabetically
 */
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

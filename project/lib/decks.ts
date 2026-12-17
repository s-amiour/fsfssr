import "server-only";
import { type Card as CardRow, type Deck as DeckRow, type Prisma } from "@/generated/prisma/client";
import { conflict, fieldConflict, unprocessable } from "./http";
import { hasCode, prisma } from "./prisma";
import type { Box, Card, Deck, DeckNode, PublicDeck } from "./types";
import {
  SEPARATOR,
  type CreateCardInput,
  type CreateDeckInput,
  type UpdateCardInput,
  type UpdateDeckInput,
} from "./validation";

export { SEPARATOR };

export interface ReadOptions {
  delay?: number;
}

const wait = (ms = 0) => (ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve());

// The rows have a Date; the API and the pages use an ISO string
function toDeck(row: DeckRow): Deck {
  return { ...row, createdAt: row.createdAt.toISOString() };
}

// reviewCount stays in the database: the API's card has the same fields as before
function toCard(row: CardRow): Card {
  const { id, deckId, front, back, box } = row;
  return { id, deckId, front, back, box: box as Box };
}

// A JSON array kept its order; a table does not, so every card list asks for one
const cardOrder = { id: "asc" } as const;

const byName = (a: Deck, b: Deck) => a.name.localeCompare(b.name);

export function toPublicDeck(deck: Deck): PublicDeck {
  const { id, name, subject, description, isPublic, slug, createdAt } = deck;
  return { id, name, subject, description, isPublic, slug, createdAt };
}

// Sorted in JavaScript: localeCompare orders the tree as before, Postgres collations may not
export async function getDecks(userId: string, options?: ReadOptions): Promise<Deck[]> {
  await wait(options?.delay);
  const rows = await prisma.deck.findMany({ where: { ownerId: userId } });
  return rows.map(toDeck).sort(byName);
}

export async function getDeck(id: number, options?: ReadOptions): Promise<Deck | null> {
  await wait(options?.delay);
  const row = await prisma.deck.findUnique({ where: { id } });
  return row && toDeck(row);
}

export async function getOwnedDeck(id: number, userId: string, options?: ReadOptions): Promise<Deck | null> {
  await wait(options?.delay);
  const row = await prisma.deck.findFirst({ where: { id, ownerId: userId } });
  return row && toDeck(row);
}

export interface PublishedDeck {
  deck: Deck;
  subtree: Deck[];
  cards: Card[];
}

export function getVisibleSubtree(deck: Deck, decks: Deck[]): Deck[] {
  const byPath = new Map(decks.filter((d) => d.ownerId === deck.ownerId).map((d) => [d.name, d]));
  const depth = deck.name.split(SEPARATOR).length;
  return getSubtree(deck, decks).filter((d) => {
    if (d.id === deck.id) return true;
    const segments = d.name.split(SEPARATOR);
    for (let i = depth + 1; i <= segments.length; i++) {
      const level = byPath.get(segments.slice(0, i).join(SEPARATOR));
      if (level && !level.isPublic) return false;
    }
    return true;
  });
}

function publish(deck: Deck, decks: Deck[], cards: Card[]): PublishedDeck | null {
  if (!deck.isPublic || !deck.slug) return null;
  const subtree = getVisibleSubtree(deck, decks);
  const ids = new Set(subtree.map((d) => d.id));
  const visible = cards.filter((c) => ids.has(c.deckId));
  return visible.length > 0 ? { deck, subtree, cards: visible } : null;
}

// The decks of the given owners and all their cards: what publish() needs to decide visibility
async function loadOwners(ownerIds: string[]): Promise<{ decks: Deck[]; cards: Card[] }> {
  const decks = (await prisma.deck.findMany({ where: { ownerId: { in: ownerIds } } })).map(toDeck);
  const cards = await prisma.card.findMany({ where: { deckId: { in: decks.map((d) => d.id) } }, orderBy: cardOrder });
  return { decks, cards: cards.map(toCard) };
}

export async function getPublishedDecks(options?: ReadOptions): Promise<PublishedDeck[]> {
  await wait(options?.delay);
  const roots = await prisma.deck.findMany({ where: { isPublic: true }, select: { ownerId: true } });
  const { decks, cards } = await loadOwners([...new Set(roots.map((d) => d.ownerId))]);
  return decks
    .filter((d) => d.isPublic)
    .sort(byName)
    .flatMap((d) => publish(d, decks, cards) ?? []);
}

export async function getPublishedDeck(slug: string, options?: ReadOptions): Promise<PublishedDeck | null> {
  await wait(options?.delay);
  const row = await prisma.deck.findUnique({ where: { slug } });
  if (!row || !row.isPublic) return null;
  const { decks, cards } = await loadOwners([row.ownerId]);
  return publish(toDeck(row), decks, cards);
}

export async function countVisibleCards(deck: Deck, options?: ReadOptions): Promise<number> {
  const subtree = getVisibleSubtree(deck, await getDecks(deck.ownerId, options));
  return prisma.card.count({ where: { deckId: { in: subtree.map((d) => d.id) } } });
}

export async function getCards(deckId: number, options?: ReadOptions): Promise<Card[]> {
  await wait(options?.delay);
  const rows = await prisma.card.findMany({ where: { deckId }, orderBy: cardOrder });
  return rows.map(toCard);
}

export const isNestedIn = (parent: Deck, deck: Deck) => deck.name.startsWith(`${parent.name}${SEPARATOR}`);

export function getSubtree(deck: Deck, decks: Deck[]): Deck[] {
  return [deck, ...decks.filter((d) => d.ownerId === deck.ownerId && isNestedIn(deck, d))];
}

export function getAncestors(deck: Deck, decks: Deck[]): Deck[] {
  return decks.filter((d) => d.ownerId === deck.ownerId && isNestedIn(d, deck));
}

export async function getCardsIn(decks: Deck[], options?: ReadOptions): Promise<Card[]> {
  await wait(options?.delay);
  const rows = await prisma.card.findMany({ where: { deckId: { in: decks.map((d) => d.id) } }, orderBy: cardOrder });
  return rows.map(toCard);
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

async function uniqueSlug(name: string, tx: Prisma.TransactionClient): Promise<string> {
  const base = slugify(name);
  const rows = await tx.deck.findMany({ where: { slug: { startsWith: base } }, select: { slug: true } });
  const taken = new Set(rows.map((d) => d.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

const emptyDeckError = (message = "Add at least one card before publishing this deck.") =>
  unprocessable("The request body is invalid.", [{ field: "isPublic", message }]);

const deckNameTaken = () => fieldConflict("name", "You already have a deck with this name.");

// One transaction: the missing parents and the deck are created together, or not at all.
// name is citext, so a parent is found regardless of case and its casing is reused.
export async function createDeck(userId: string, input: CreateDeckInput): Promise<Deck> {
  if (input.isPublic) throw emptyDeckError("A new deck has no cards yet. Add a card, then publish it from the deck page.");
  try {
    return await prisma.$transaction(async (tx) => {
      const segments = input.name.split(SEPARATOR);
      let path = "";

      for (const segment of segments.slice(0, -1)) {
        path = path ? `${path}${SEPARATOR}${segment}` : segment;
        const ancestor = await tx.deck.findUnique({ where: { ownerId_name: { ownerId: userId, name: path } } });
        if (ancestor) {
          path = ancestor.name;
          continue;
        }
        await tx.deck.create({ data: { ownerId: userId, name: path } });
      }

      const name = path ? `${path}${SEPARATOR}${segments[segments.length - 1]}` : input.name;
      const row = await tx.deck.create({
        data: { ownerId: userId, name, subject: input.subject, description: input.description },
      });
      return toDeck(row);
    });
  } catch (err) {
    // P2002 on (ownerId, name): the deck already exists
    if (hasCode(err, "P2002")) throw deckNameTaken();
    throw err;
  }
}

const parentPath = (name: string) => name.split(SEPARATOR).slice(0, -1).join(SEPARATOR);

export interface DeckChange {
  deck: Deck;
  renamed: Deck[];
}

// One transaction: a rename rewrites the name of every nested deck, and either all of them change or none does
export async function updateDeck(id: number, userId: string, input: UpdateDeckInput): Promise<DeckChange | null> {
  try {
    return await prisma.$transaction(async (tx) => {
      const decks = (await tx.deck.findMany({ where: { ownerId: userId } })).map(toDeck);
      const deck = decks.find((d) => d.id === id);
      if (!deck) return null;
      const renamed: Deck[] = [];
      const data: Prisma.DeckUpdateInput = {};

      if (input.name !== undefined && input.name !== deck.name) {
        const invalid = (message: string) => unprocessable("The request body is invalid.", [{ field: "name", message }]);
        if (parentPath(input.name).toLowerCase() !== parentPath(deck.name).toLowerCase()) {
          throw invalid("Only the last part of the name can change; moving a deck to another parent is not supported.");
        }
        const subtree = getSubtree(deck, decks);
        const inSubtree = new Set(subtree.map((d) => d.id));
        const taken = new Set(decks.filter((d) => !inSubtree.has(d.id)).map((d) => d.name.toLowerCase()));
        const parent = parentPath(deck.name);
        const leaf = input.name.split(SEPARATOR).at(-1);
        const newName = parent ? `${parent}${SEPARATOR}${leaf}` : `${leaf}`;
        const nextNames = subtree.map((d) => (d.id === deck.id ? newName : `${newName}${d.name.slice(deck.name.length)}`));
        if (nextNames.some((n) => taken.has(n.toLowerCase()))) throw deckNameTaken();
        for (const [i, d] of subtree.entries()) {
          d.name = nextNames[i];
          if (d.id === deck.id) continue;
          renamed.push(toDeck(await tx.deck.update({ where: { id: d.id }, data: { name: d.name } })));
        }
        data.name = newName;
      }
      if (input.subject !== undefined) data.subject = input.subject;
      if (input.description !== undefined) data.description = input.description;
      if (input.isPublic !== undefined) {
        if (input.isPublic && !deck.isPublic) {
          const ids = getVisibleSubtree(deck, decks).map((d) => d.id);
          if ((await tx.card.count({ where: { deckId: { in: ids } } })) === 0) throw emptyDeckError();
        }
        data.isPublic = input.isPublic;
        if (input.isPublic && !deck.slug) data.slug = await uniqueSlug(deck.name, tx);
      }
      const row = await tx.deck.update({ where: { id }, data });
      return { deck: toDeck(row), renamed };
    });
  } catch (err) {
    // The checks above ran inside the transaction: a P2002 here means another request
    // took the same name or slug at the same moment
    if (hasCode(err, "P2002")) throw conflict("Your decks changed at the same time. Reload the page and try again.");
    throw err;
  }
}

// Returns the deleted decks, so the caller can revalidate their pages.
// One statement: the foreign keys cascade to the cards, their reviews and the study sessions.
export async function deleteDeck(id: number, userId: string): Promise<Deck[]> {
  const decks = await getDecks(userId);
  const deck = decks.find((d) => d.id === id);
  if (!deck) return [];
  const subtree = getSubtree(deck, decks);
  const { count } = await prisma.deck.deleteMany({ where: { id: { in: subtree.map((d) => d.id) }, ownerId: userId } });
  return count > 0 ? subtree : [];
}

// null: the deck was deleted in the meantime (P2003, the foreign key refused the card)
export async function createCard(deckId: number, input: CreateCardInput): Promise<Card | null> {
  try {
    return toCard(await prisma.card.create({ data: { deckId, front: input.front, back: input.back } }));
  } catch (err) {
    if (hasCode(err, "P2003")) return null;
    throw err;
  }
}

export async function getCard(id: number): Promise<Card | null> {
  const row = await prisma.card.findUnique({ where: { id } });
  return row && toCard(row);
}

export async function updateCard(id: number, input: UpdateCardInput): Promise<Card | null> {
  try {
    return toCard(await prisma.card.update({ where: { id }, data: { front: input.front, back: input.back } }));
  } catch (err) {
    if (hasCode(err, "P2025")) return null;
    throw err;
  }
}

// The card's reviews go with it (onDelete: Cascade)
export async function deleteCard(id: number): Promise<boolean> {
  const { count } = await prisma.card.deleteMany({ where: { id } });
  return count === 1;
}

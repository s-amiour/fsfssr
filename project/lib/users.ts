import "server-only";
import { randomUUID } from "node:crypto";
import { fieldError } from "./http";
import { mutate, readJson } from "./store";
import type { Card, Deck, PublicUser, Review, StudySession, User } from "./types";

export const ADMIN_USER_ID = "3f0c2a8e-6b1d-4c7a-9e52-8d4b1f6a7c30";

export function toPublicUser(user: User): PublicUser {
  const { id, username, createdAt } = user;
  return { id, username, createdAt };
}

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const usernameTaken = () => fieldError("username", "This username is already taken.");

export async function getUserById(id: string): Promise<User | null> {
  const users = await readJson<User[]>("users.json");
  return users.find((u) => u.id === id) ?? null;
}

export async function getUserByUsername(username: string): Promise<User | null> {
  const users = await readJson<User[]>("users.json");
  return users.find((u) => sameName(u.username, username)) ?? null;
}

export function createUser(username: string, passwordHash: string): Promise<User> {
  return mutate<User, User>("users.json", (users) => {
    if (users.some((u) => sameName(u.username, username))) throw usernameTaken();
    const user: User = { id: randomUUID(), username, passwordHash, createdAt: new Date().toISOString() };
    users.push(user);
    return user;
  });
}

export function updateUsername(id: string, username: string): Promise<User | null> {
  return mutate<User, User | null>("users.json", (users) => {
    const user = users.find((u) => u.id === id);
    if (!user) return null;
    if (users.some((u) => u.id !== id && sameName(u.username, username))) throw usernameTaken();
    user.username = username;
    return { ...user };
  });
}

export function updatePasswordHash(id: string, passwordHash: string): Promise<User | null> {
  return mutate<User, User | null>("users.json", (users) => {
    const user = users.find((u) => u.id === id);
    if (!user) return null;
    user.passwordHash = passwordHash;
    return { ...user };
  });
}

export async function deleteUser(id: string): Promise<Deck[]> {
  const removed = await mutate<Deck, Deck[]>("decks.json", (decks) => {
    const owned = decks.filter((d) => d.ownerId === id);
    decks.splice(0, decks.length, ...decks.filter((d) => d.ownerId !== id));
    return owned;
  });
  const deckIds = new Set(removed.map((d) => d.id));
  const cardIds = await mutate<Card, Set<number>>("cards.json", (cards) => {
    const gone = new Set(cards.filter((c) => deckIds.has(c.deckId)).map((c) => c.id));
    cards.splice(0, cards.length, ...cards.filter((c) => !gone.has(c.id)));
    return gone;
  });
  await mutate<Review, void>("reviews.json", (reviews) => {
    reviews.splice(0, reviews.length, ...reviews.filter((r) => r.userId !== id && !cardIds.has(r.cardId)));
  });
  await mutate<StudySession, void>("sessions.json", (sessions) => {
    sessions.splice(0, sessions.length, ...sessions.filter((s) => s.userId !== id && !deckIds.has(s.deckId)));
  });
  await mutate<User, void>("users.json", (users) => {
    users.splice(0, users.length, ...users.filter((u) => u.id !== id));
  });
  return removed;
}

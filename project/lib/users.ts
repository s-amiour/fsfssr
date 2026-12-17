import "server-only";
import { type User as UserRow } from "@/generated/prisma/client";
import { getDecks } from "./decks";
import { fieldConflict } from "./http";
import { hasCode, prisma } from "./prisma";
import type { Deck, PublicUser, User } from "./types";

export const ADMIN_USER_ID = "3f0c2a8e-6b1d-4c7a-9e52-8d4b1f6a7c30";

export function toPublicUser(user: User): PublicUser {
  const { id, username, createdAt } = user;
  return { id, username, createdAt };
}

// The row has a Date; the API and the pages use an ISO string
function toUser(row: UserRow): User {
  return { ...row, createdAt: row.createdAt.toISOString() };
}

const usernameTaken = () => fieldConflict("username", "This username is already taken.");

export async function getUserById(id: string): Promise<User | null> {
  const row = await prisma.user.findUnique({ where: { id } });
  return row && toUser(row);
}

// username is citext: "ADMIN" finds "admin"
export async function getUserByUsername(username: string): Promise<User | null> {
  const row = await prisma.user.findUnique({ where: { username } });
  return row && toUser(row);
}

// No read-then-check: two sign-ups for the same name at once would both pass it.
// The unique index refuses the second one (P2002), which becomes a 409.
export async function createUser(username: string, passwordHash: string): Promise<User> {
  try {
    return toUser(await prisma.user.create({ data: { username, passwordHash } }));
  } catch (err) {
    if (hasCode(err, "P2002")) throw usernameTaken();
    throw err;
  }
}

export async function updateUsername(id: string, username: string): Promise<User | null> {
  try {
    return toUser(await prisma.user.update({ where: { id }, data: { username } }));
  } catch (err) {
    if (hasCode(err, "P2025")) return null;
    if (hasCode(err, "P2002")) throw usernameTaken();
    throw err;
  }
}

export async function updatePasswordHash(id: string, passwordHash: string): Promise<User | null> {
  try {
    return toUser(await prisma.user.update({ where: { id }, data: { passwordHash } }));
  } catch (err) {
    if (hasCode(err, "P2025")) return null;
    throw err;
  }
}

// Returns the user's decks, so the caller can revalidate their pages.
// The foreign keys cascade: decks, cards, study sessions and reviews go with the user.
export async function deleteUser(id: string): Promise<Deck[]> {
  const decks = await getDecks(id);
  const { count } = await prisma.user.deleteMany({ where: { id } });
  return count === 1 ? decks : [];
}

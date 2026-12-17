import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { unauthorized } from "./http";
import { createSessionToken, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, verifySessionToken } from "./session-token";
import type { User } from "./types";
import { getUserById } from "./users";

export const LOGIN_PATH = "/account/login";
export const SIGNUP_PATH = "/account/signup";
const STALE_SESSION_PATH = "/api/auth/session/clear";

export const getSessionUser = cache(async (): Promise<User | null> => {
  const userId = verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  return userId ? getUserById(userId) : null;
});

export async function requireUser(): Promise<User> {
  const user = await getSessionUser();
  if (!user) redirect((await cookies()).has(SESSION_COOKIE) ? STALE_SESSION_PATH : LOGIN_PATH);
  return user;
}

export async function requireApiUser(): Promise<User> {
  const user = await getSessionUser();
  if (!user) throw unauthorized();
  return user;
}

export async function startSession(userId: string): Promise<void> {
  const expires = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);
  (await cookies()).set(SESSION_COOKIE, createSessionToken(userId, expires), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

export function safeNextPath(next: string | string[] | undefined | null): string {
  const value = Array.isArray(next) ? next[0] : next;
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/";
  if (value === LOGIN_PATH || value.startsWith(`${LOGIN_PATH}?`) || value === SIGNUP_PATH) return "/";
  return value;
}

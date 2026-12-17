import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "recall_session";
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

const DEV_SECRET = "recall-dev-only-session-secret-do-not-use-in-production";

function secret(): string {
  const value = process.env.SESSION_SECRET;
  if (value) return value;
  if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET must be set in production.");
  return DEV_SECRET;
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

export function createSessionToken(userId: string, expiresAt: Date): string {
  const payload = `${userId}.${expiresAt.getTime()}`;
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, expires, signature] = parts;
  if (!userId || !/^\d+$/.test(expires) || Number(expires) <= Date.now()) return null;
  const expected = Buffer.from(sign(`${userId}.${expires}`));
  const actual = Buffer.from(signature);
  return actual.length === expected.length && timingSafeEqual(actual, expected) ? userId : null;
}

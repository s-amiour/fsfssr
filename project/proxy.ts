import { type NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "./lib/session-token";

const AUTH_PAGES = new Set(["/account/login", "/account/signup"]);

const isApi = (pathname: string) => pathname.startsWith("/api/");

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const loggedIn = verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value) !== null;

  if (AUTH_PAGES.has(pathname)) {
    return loggedIn ? NextResponse.redirect(new URL("/", request.url)) : NextResponse.next();
  }
  if (loggedIn) return NextResponse.next();

  if (isApi(pathname)) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Log in to continue." } },
      { status: 401 },
    );
  }
  const login = new URL("/account/login", request.url);
  login.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: [
    "/",
    "/decks/:path*",
    "/stats",
    "/account/:path*",
    "/api/decks/:path*",
    "/api/cards/:path*",
    "/api/auth/account",
  ],
};

import { NextResponse } from "next/server";
import { endSession, getSessionUser, LOGIN_PATH } from "@/lib/session";

export async function GET(request: Request) {
  if (!(await getSessionUser())) await endSession();
  return NextResponse.redirect(new URL(LOGIN_PATH, request.url));
}

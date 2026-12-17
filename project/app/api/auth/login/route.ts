import { NextResponse } from "next/server";
import { errorResponse, readBody, unauthorized, validate } from "@/lib/http";
import { burnPasswordCheck, verifyPassword } from "@/lib/password";
import { startSession } from "@/lib/session";
import { getUserByUsername, toPublicUser } from "@/lib/users";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const input = validate(loginSchema, await readBody(request));
    const user = await getUserByUsername(input.username);
    if (!user) await burnPasswordCheck(input.password);
    if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
      throw unauthorized("Incorrect username or password.");
    }
    await startSession(user.id);
    return NextResponse.json({ user: toPublicUser(user) });
  } catch (error) {
    return errorResponse(error);
  }
}

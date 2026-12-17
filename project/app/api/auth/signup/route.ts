import { NextResponse } from "next/server";
import { errorResponse, readBody, validate } from "@/lib/http";
import { hashPassword } from "@/lib/password";
import { startSession } from "@/lib/session";
import { createUser, toPublicUser } from "@/lib/users";
import { signupSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const input = validate(signupSchema, await readBody(request));
    const user = await createUser(input.username, await hashPassword(input.password));
    await startSession(user.id);
    return NextResponse.json({ user: toPublicUser(user) }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

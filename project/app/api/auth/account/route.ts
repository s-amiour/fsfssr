import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { errorResponse, fieldError, forbidden, notFound, readBody, validate } from "@/lib/http";
import { hashPassword, verifyPassword } from "@/lib/password";
import { endSession, requireApiUser } from "@/lib/session";
import { ADMIN_USER_ID, deleteUser, toPublicUser, updatePasswordHash, updateUsername } from "@/lib/users";
import { changePasswordSchema, deleteAccountSchema, updateUsernameSchema } from "@/lib/validation";

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export async function GET() {
  try {
    const user = await requireApiUser();
    return NextResponse.json({ user: toPublicUser(user) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireApiUser();
    const body = await readBody(request);
    let updated;
    if (isObject(body) && "username" in body) {
      const { username } = validate(updateUsernameSchema, body);
      updated = await updateUsername(user.id, username);
    } else {
      const input = validate(changePasswordSchema, body);
      if (!(await verifyPassword(input.currentPassword, user.passwordHash))) {
        throw fieldError("currentPassword", "Current password is incorrect.");
      }
      updated = await updatePasswordHash(user.id, await hashPassword(input.newPassword));
    }
    if (!updated) throw notFound("Your account was not found.");
    return NextResponse.json({ user: toPublicUser(updated) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireApiUser();
    if (user.id === ADMIN_USER_ID) throw forbidden("The admin dev account can't be deleted.");
    const { password } = validate(deleteAccountSchema, await readBody(request));
    if (!(await verifyPassword(password, user.passwordHash))) throw fieldError("password", "Password is incorrect.");
    const removed = await deleteUser(user.id);
    await endSession();
    revalidatePath("/");
    for (const deck of removed) {
      revalidatePath(`/decks/${deck.id}`);
      if (deck.slug) revalidatePath(`/explore/${deck.slug}`);
    }
    if (removed.some((d) => d.slug)) revalidatePath("/explore");
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}

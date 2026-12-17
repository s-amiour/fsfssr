import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { createDeck, getDecks, toPublicDeck } from "@/lib/decks";
import { errorResponse, readBody, validate } from "@/lib/http";
import { revalidateDeck } from "@/lib/revalidate";
import { requireApiUser } from "@/lib/session";
import { createDeckSchema } from "@/lib/validation";

export async function GET() {
  try {
    const user = await requireApiUser();
    const decks = await getDecks(user.id, { delay: 600 });
    return NextResponse.json({ decks: decks.map(toPublicDeck) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const input = validate(createDeckSchema, await readBody(request));
    const deck = await createDeck(user.id, input);
    revalidatePath("/");
    await revalidateDeck(deck);
    return NextResponse.json(
      { deck: toPublicDeck(deck) },
      { status: 201, headers: { Location: `/api/decks/${deck.id}` } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}

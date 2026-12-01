import type { Metadata } from "next";
import Link from "next/link";
import { NewDeckForm } from "@/components/new-deck-form";

export const metadata: Metadata = {
  title: "New deck",
};

export default function NewDeckPage() {
  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">New deck</h1>
      <p className="mt-2 text-sm text-foreground/60">
        Start with an empty deck and add cards to it. Generating a deck from your notes with AI comes later.
      </p>
      <NewDeckForm />
      <Link href="/" className="mt-8 inline-block text-sm underline underline-offset-4">
        Back to my decks
      </Link>
    </section>
  );
}

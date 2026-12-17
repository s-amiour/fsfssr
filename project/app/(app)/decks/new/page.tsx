import type { Metadata } from "next";
import { BackLink } from "@/components/back-link";
import { NewDeckForm } from "@/components/new-deck-form";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "New deck",
};

export default async function NewDeckPage() {
  await requireUser();
  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-8">
      <BackLink href="/" label="Back to my decks" />
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Create deck</h1>
      <p className="mt-2 text-sm text-foreground/60">Initialize an empty deck, then add cards to it.</p>
      <NewDeckForm />
    </section>
  );
}

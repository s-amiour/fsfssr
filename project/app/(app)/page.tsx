import type { Metadata } from "next";
import { DeckTree } from "@/components/deck-tree";
import { buildTree, getDecks } from "@/lib/decks";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "My decks · Recall" },
};

export default async function HomePage() {
  const user = await requireUser();
  const decks = await getDecks(user.id);
  const tree = buildTree(decks);

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">My decks</h1>
        <button
          type="button"
          disabled
          title="Recently studied deck, coming soon"
          className="rounded-md border border-foreground/15 px-3 py-1.5 text-sm text-foreground/50 disabled:cursor-not-allowed"
        >
          Recent
        </button>
      </div>

      <div className="mt-6 flex min-h-0 flex-col rounded-lg border border-foreground/10">
        <h2 className="border-b border-foreground/10 px-4 py-2 text-sm font-medium">Deck</h2>
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {tree.length > 0 ? (
            <DeckTree nodes={tree} />
          ) : (
            <p className="p-2 text-sm text-foreground/60">No decks yet.</p>
          )}
        </div>
      </div>
    </section>
  );
}

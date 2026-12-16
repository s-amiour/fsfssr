"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiFetch } from "@/lib/api-client";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function DeleteDeckButton({ deckId, nestedCount, cardCount }: { deckId: number; nestedCount: number; cardCount: number }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDelete() {
    setDeleting(true);
    setError(null);
    try {
      await apiFetch<void>(`/api/decks/${deckId}`, { method: "DELETE" });
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete the deck.");
      setDeleting(false);
      setConfirming(false);
    }
  }

  const parts = [];
  if (nestedCount > 0) parts.push(plural(nestedCount, "nested deck"));
  if (cardCount > 0) parts.push(plural(cardCount, "card"));
  const warning = parts.length > 0 ? `This also deletes ${parts.join(" and ")}. ` : "";

  return (
    <div className="flex flex-wrap items-center gap-3">
      {confirming ? (
        <>
          <p className="text-sm text-foreground/70">{warning}This cannot be undone.</p>
          <button
            type="button"
            onClick={onDelete}
            disabled={deleting}
            className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            {deleting ? "Deleting…" : "Confirm delete"}
          </button>
          {!deleting && (
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="rounded-md border border-foreground/15 px-4 py-2 text-sm hover:border-foreground/40"
            >
              Cancel
            </button>
          )}
        </>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="rounded-md border border-red-500 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-500/10 dark:text-red-400"
        >
          Delete deck
        </button>
      )}
      {error && (
        <p role="alert" className="w-full text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiFetch } from "@/lib/api-client";

export function DeleteCardButton({ cardId }: { cardId: number }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDelete() {
    setDeleting(true);
    setError(null);
    try {
      await apiFetch<void>(`/api/cards/${cardId}`, { method: "DELETE" });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete the card.");
      setDeleting(false);
      setConfirming(false);
    }
  }

  const linkClass = "text-xs underline-offset-4 hover:underline disabled:opacity-50";

  return (
    <span className="flex items-center gap-2">
      {error && (
        <span role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </span>
      )}
      {confirming ? (
        <>
          <button type="button" onClick={onDelete} disabled={deleting} className={`${linkClass} text-red-600 dark:text-red-400`}>
            {deleting ? "Deleting…" : "Confirm delete"}
          </button>
          {!deleting && (
            <button type="button" onClick={() => setConfirming(false)} className={`${linkClass} text-foreground/60`}>
              Cancel
            </button>
          )}
        </>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          aria-label="Delete card"
          title="Delete card"
          className="flex size-9 items-center justify-center rounded-md text-red-600 hover:bg-red-500/10 dark:text-red-400"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden="true">
            <path d="M3 6h18" />
            <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
            <path d="M10 11v6M14 11v6" />
          </svg>
        </button>
      )}
    </span>
  );
}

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
          className={`${linkClass} text-foreground/60 hover:text-red-600`}
        >
          Delete
        </button>
      )}
    </span>
  );
}

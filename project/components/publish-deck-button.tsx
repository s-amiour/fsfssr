"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiFetch } from "@/lib/api-client";

export function PublishDeckButton({ deckId, isPublic, canPublish }: { deckId: number; isPublic: boolean; canPublish: boolean }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const blocked = !isPublic && !canPublish;

  async function onToggle() {
    setSaving(true);
    setError(null);
    try {
      await apiFetch(`/api/decks/${deckId}`, { method: "PATCH", body: JSON.stringify({ isPublic: !isPublic }) });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the deck.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        disabled={saving || blocked}
        title={blocked ? "Add at least one card before publishing this deck." : undefined}
        className="rounded-md border border-foreground/15 px-3 py-1.5 text-sm hover:border-foreground/40 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {saving ? "Saving…" : isPublic ? "Unpublish" : "Publish"}
      </button>
      {error && (
        <p role="alert" className="w-full text-center text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </>
  );
}

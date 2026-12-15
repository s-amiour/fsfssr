"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { ApiClientError, apiFetch, fieldErrorsByName } from "@/lib/api-client";
import type { Card } from "@/lib/types";

export function AddCardForm({ deckId }: { deckId: number }) {
  const router = useRouter();
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);
    setFieldErrors({});
    try {
      await apiFetch<{ card: Card }>(`/api/decks/${deckId}/cards`, {
        method: "POST",
        body: JSON.stringify({ front, back }),
      });
      setFront("");
      setBack("");
      router.refresh();
    } catch (error) {
      if (error instanceof ApiClientError) {
        setFieldErrors(fieldErrorsByName(error.fieldErrors));
        setFormError(error.message);
      } else {
        setFormError("Could not add the card.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "mt-1 w-full rounded-md border border-foreground/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground/50";

  return (
    <form onSubmit={onSubmit} noValidate className="mt-2 space-y-3 rounded-lg border border-foreground/10 p-4">
      <div>
        <label htmlFor="front" className="text-sm font-medium">
          Front
        </label>
        <input
          id="front"
          value={front}
          onChange={(e) => setFront(e.target.value)}
          aria-invalid={Boolean(fieldErrors.front)}
          className={inputClass}
        />
        {fieldErrors.front && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{fieldErrors.front}</p>}
      </div>
      <div>
        <label htmlFor="back" className="text-sm font-medium">
          Back
        </label>
        <textarea
          id="back"
          rows={3}
          value={back}
          onChange={(e) => setBack(e.target.value)}
          aria-invalid={Boolean(fieldErrors.back)}
          className={inputClass}
        />
        {fieldErrors.back && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{fieldErrors.back}</p>}
      </div>
      {formError && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {formError}
        </p>
      )}
      <button
        type="submit"
        disabled={submitting}
        className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-50"
      >
        {submitting ? "Adding…" : "Add card"}
      </button>
    </form>
  );
}

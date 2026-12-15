"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useId, useRef, useState } from "react";
import { ApiClientError, apiFetch, fieldErrorsByName } from "@/lib/api-client";
import type { Card } from "@/lib/types";

export function EditCardButton({ card }: { card: Card }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [front, setFront] = useState(card.front);
  const [back, setBack] = useState(card.back);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function open() {
    setFront(card.front);
    setBack(card.back);
    setFormError(null);
    setFieldErrors({});
    dialogRef.current?.showModal();
  }

  const close = () => dialogRef.current?.close();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    setFieldErrors({});
    try {
      await apiFetch<{ card: Card }>(`/api/cards/${card.id}`, {
        method: "PATCH",
        body: JSON.stringify({ front, back }),
      });
      close();
      router.refresh();
    } catch (error) {
      if (error instanceof ApiClientError) {
        setFieldErrors(fieldErrorsByName(error.fieldErrors));
        setFormError(error.message);
      } else {
        setFormError("Could not save the card.");
      }
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "mt-1 w-full rounded-md border border-foreground/15 bg-transparent px-3 py-2 text-lg outline-none focus:border-foreground/50";

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="text-xs text-foreground/60 underline-offset-4 hover:text-foreground hover:underline"
      >
        Edit
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-auto w-[min(42rem,calc(100%-2rem))] rounded-xl border border-foreground/15 bg-background p-0 text-foreground backdrop:bg-black/60"
      >
        <form onSubmit={onSubmit} noValidate className="space-y-4 p-6">
          <h2 id={titleId} className="text-base font-semibold">
            Edit card
          </h2>
          <div>
            <label htmlFor={`front-${card.id}`} className="text-sm font-medium">
              Front
            </label>
            <textarea
              id={`front-${card.id}`}
              rows={2}
              value={front}
              onChange={(e) => setFront(e.target.value)}
              aria-invalid={Boolean(fieldErrors.front)}
              className={inputClass}
            />
            {fieldErrors.front && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{fieldErrors.front}</p>}
          </div>
          <div>
            <label htmlFor={`back-${card.id}`} className="text-sm font-medium">
              Back
            </label>
            <textarea
              id={`back-${card.id}`}
              rows={5}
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
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={close}
              className="rounded-md border border-foreground/15 px-4 py-2 text-sm hover:border-foreground/40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

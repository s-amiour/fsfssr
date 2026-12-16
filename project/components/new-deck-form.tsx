"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { ApiClientError, apiFetch, fieldErrorsByName } from "@/lib/api-client";
import type { PublicDeck } from "@/lib/types";

const SEPARATOR = "::";

type DecksState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; paths: string[] };

function parentPaths(decks: PublicDeck[]): string[] {
  const paths = new Set<string>();
  for (const deck of decks) {
    const segments = deck.name.split(SEPARATOR);
    for (let i = 1; i <= segments.length; i++) paths.add(segments.slice(0, i).join(SEPARATOR));
  }
  return [...paths].sort((a, b) => a.localeCompare(b));
}

export function NewDeckForm() {
  const router = useRouter();
  const [decks, setDecks] = useState<DecksState>({ status: "loading" });
  const [reload, setReload] = useState(0);
  const [parent, setParent] = useState("");
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<{ decks: PublicDeck[] }>("/api/decks", { signal: controller.signal })
      .then(({ decks }) => setDecks({ status: "ready", paths: parentPaths(decks) }))
      .catch((error) => {
        if (controller.signal.aborted) return;
        setDecks({ status: "error", message: error instanceof Error ? error.message : "Could not load your decks." });
      });
    return () => controller.abort();
  }, [reload]);

  const retry = useCallback(() => {
    setDecks({ status: "loading" });
    setReload((n) => n + 1);
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFormError(null);
    setFieldErrors({});
    const fullName = parent ? `${parent}${SEPARATOR}${name}` : name;
    try {
      const { deck } = await apiFetch<{ deck: PublicDeck }>("/api/decks", {
        method: "POST",
        body: JSON.stringify({ name: fullName, subject, description, isPublic }),
      });
      router.push(`/decks/${deck.id}`);
      router.refresh();
    } catch (error) {
      if (error instanceof ApiClientError) {
        setFieldErrors(fieldErrorsByName(error.fieldErrors));
        setFormError(error.message);
      } else {
        setFormError("Could not create the deck.");
      }
      setSubmitting(false);
    }
  }

  const inputClass =
    "mt-1 w-full rounded-md border border-foreground/15 bg-transparent px-3 py-2 text-sm outline-none focus:border-foreground/50";

  const optionClass = "bg-white text-black";
  const optionalTag = <span className="ml-1 text-xs font-normal text-blue-600 dark:text-blue-400">(optional)</span>;

  return (
    <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
      <div>
        <label htmlFor="parent" className="text-sm font-medium">
          Parent deck
        </label>
        {decks.status === "loading" && (
          <p role="status" className="mt-1 animate-pulse text-sm text-foreground/60">
            Loading your decks…
          </p>
        )}
        {decks.status === "error" && (
          <div role="alert" className="mt-1 flex items-center gap-3 text-sm text-red-600 dark:text-red-400">
            <span>{decks.message}</span>
            <button type="button" onClick={retry} className="underline underline-offset-4">
              Retry
            </button>
          </div>
        )}
        {decks.status === "ready" &&
          (decks.paths.length === 0 ? (
            <p className="mt-1 text-sm text-foreground/60">You have no decks yet. This one will be at the top level.</p>
          ) : (
            <select id="parent" value={parent} onChange={(e) => setParent(e.target.value)} className={inputClass}>
              <option value="" className={optionClass}>
                None (root)
              </option>
              {decks.paths.map((path) => (
                <option key={path} value={path} className={optionClass}>
                  {path.split(SEPARATOR).join(" / ")}
                </option>
              ))}
            </select>
          ))}
      </div>

      <div>
        <label htmlFor="name" className="text-sm font-medium">
          Name
        </label>
        <input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={`e.g. ING_NDMS, or Course${SEPARATOR}Chapter`}
          aria-invalid={Boolean(fieldErrors.name)}
          aria-describedby={fieldErrors.name ? "name-error" : undefined}
          className={inputClass}
        />
        {fieldErrors.name && (
          <p id="name-error" className="mt-1 text-sm text-red-600 dark:text-red-400">
            {fieldErrors.name}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="subject" className="text-sm font-medium">
          Subject
          {optionalTag}
        </label>
        <input
          id="subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="e.g. Web Development"
          aria-invalid={Boolean(fieldErrors.subject)}
          aria-describedby={fieldErrors.subject ? "subject-error" : undefined}
          className={inputClass}
        />
        {fieldErrors.subject && (
          <p id="subject-error" className="mt-1 text-sm text-red-600 dark:text-red-400">
            {fieldErrors.subject}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="description" className="text-sm font-medium">
          Description
          {optionalTag}
        </label>
        <textarea
          id="description"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What is this deck for?"
          aria-invalid={Boolean(fieldErrors.description)}
          aria-describedby={fieldErrors.description ? "description-error" : undefined}
          className={inputClass}
        />
        {fieldErrors.description && (
          <p id="description-error" className="mt-1 text-sm text-red-600 dark:text-red-400">
            {fieldErrors.description}
          </p>
        )}
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
        Publish deck on Explore
      </label>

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
        {submitting ? "Creating…" : "Create"}
      </button>
    </form>
  );
}

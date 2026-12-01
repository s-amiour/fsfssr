"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import type { Card } from "@/lib/types";

type State = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; cards: Card[] };

export function DueCards({ deckId }: { deckId: number }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    apiFetch<{ cards: Card[] }>(`/api/decks/${deckId}/due`, { signal: controller.signal })
      .then(({ cards }) => setState({ status: "ready", cards }))
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState({ status: "error", message: error instanceof Error ? error.message : "Could not load due cards." });
      });
    return () => controller.abort();
  }, [deckId, attempt]);

  const retry = () => {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  };

  return (
    <section aria-labelledby="due-heading" className="mt-6 rounded-lg border border-foreground/10 p-4">
      <h2 id="due-heading" className="text-sm font-medium">
        Due now
      </h2>
      {state.status === "loading" && (
        <div role="status" aria-label="Loading due cards" className="mt-2 space-y-2">
          <div className="h-4 w-2/3 animate-pulse rounded bg-foreground/10" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-foreground/10" />
        </div>
      )}
      {state.status === "error" && (
        <div role="alert" className="mt-2 flex items-center gap-3 text-sm text-red-600 dark:text-red-400">
          <span>{state.message}</span>
          <button type="button" onClick={retry} className="underline underline-offset-4">
            Retry
          </button>
        </div>
      )}
      {state.status === "ready" &&
        (state.cards.length === 0 ? (
          <p className="mt-2 text-sm text-foreground/60">Nothing is due. Come back later.</p>
        ) : (
          <>
            <p className="mt-1 text-sm text-foreground/60">
              {state.cards.length} {state.cards.length === 1 ? "card" : "cards"} to review, nested decks included.
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {state.cards.slice(0, 5).map((card) => (
                <li key={card.id}>{card.question}</li>
              ))}
            </ul>
          </>
        ))}
    </section>
  );
}

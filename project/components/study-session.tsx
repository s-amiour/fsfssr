"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BackLink } from "@/components/back-link";
import { apiFetch } from "@/lib/api-client";
import { formatGrade, gradePercent } from "@/lib/grade";
import type { ReviewResult, StudySession as SavedSession } from "@/lib/types";

export interface StudyCard {
  id: number;
  front: string;
  back: string;
}

interface Answer {
  cardId: number;
  result: ReviewResult;
  answeredAt: string;
}

interface State {
  queue: number[];
  revealed: boolean;
  answers: Answer[];
  saving: boolean;
  error: string | null;
  saved: SavedSession | null;
}

const freshState = (cards: StudyCard[]): State => ({
  queue: cards.map((_, i) => i),
  revealed: false,
  answers: [],
  saving: false,
  error: null,
  saved: null,
});

const buttonClass = "rounded-md border border-foreground/15 px-4 py-2 text-sm font-medium hover:border-foreground/40 disabled:opacity-50";
const primaryClass = "rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90 disabled:opacity-50";

export function StudySession({ deckId, deckName, cards }: { deckId: number; deckName: string; cards: StudyCard[] }) {
  const [state, setState] = useState(() => freshState(cards));
  const current = state.queue.length > 0 ? cards[state.queue[0]] : null;
  const answeredIds = new Set(state.answers.map((a) => a.cardId));
  const isReplay = current !== null && answeredIds.has(current.id);

  const save = useCallback(
    async (answers: Answer[]) => {
      setState((s) => ({ ...s, saving: true, error: null }));
      try {
        const { session } = await apiFetch<{ session: SavedSession }>(`/api/decks/${deckId}/sessions`, {
          method: "POST",
          body: JSON.stringify({ answers }),
        });
        setState((s) => ({ ...s, saving: false, saved: session }));
      } catch (err) {
        setState((s) => ({ ...s, saving: false, error: err instanceof Error ? err.message : "Could not save the session." }));
      }
    },
    [deckId],
  );

  const reveal = useCallback(() => setState((s) => ({ ...s, revealed: true })), []);

  const answer = useCallback(
    (result: ReviewResult) => {
      if (!current || !state.revealed) return;
      const [head, ...rest] = state.queue;
      const answers = [...state.answers, { cardId: current.id, result, answeredAt: new Date().toISOString() }];
      const queue = result === "AGAIN" ? [...rest, head] : rest;
      setState((s) => ({ ...s, queue, answers, revealed: false }));
      if (queue.length === 0) void save(answers);
    },
    [current, state.revealed, state.queue, state.answers, save],
  );

  useEffect(() => {
    if (!current) return;
    function onKey(event: KeyboardEvent) {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target?.closest("input, textarea, [contenteditable]")) return;
      if (event.key === " " || event.key === "Enter") {
        if (state.revealed || target?.closest("button, a")) return;
        event.preventDefault();
        reveal();
      } else if (state.revealed && event.key === "1") answer("AGAIN");
      else if (state.revealed && event.key === "2") answer("PASS");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, state.revealed, reveal, answer]);

  if (!current) {
    return (
      <section className="mx-auto w-full max-w-3xl px-4 py-8 text-center">
        <p className="text-sm text-foreground/60">{deckName}</p>
        {state.saved ? (
          <>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight">Session complete</h1>
            <p className="mt-6 text-5xl font-semibold tabular-nums">{formatGrade(state.saved.points, state.saved.cardCount)}</p>
            <p className="mt-2 text-sm text-foreground/60">{gradePercent(state.saved.points, state.saved.cardCount)}%</p>
            <div className="mt-8 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => setState(freshState(cards))} className={primaryClass}>
                Study again
              </button>
              <Link href={`/decks/${deckId}`} className={buttonClass}>
                Back to deck
              </Link>
            </div>
          </>
        ) : state.error ? (
          <>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight">The session was not saved</h1>
            <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">
              {state.error}
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => save(state.answers)} className={primaryClass}>
                Try again
              </button>
              <Link href={`/decks/${deckId}`} className={buttonClass}>
                Back to deck
              </Link>
            </div>
          </>
        ) : (
          <p className="mt-6 text-sm text-foreground/60" aria-live="polite">
            Saving your session…
          </p>
        )}
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-8">
      <div className="flex items-center justify-between gap-4">
        <BackLink href={`/decks/${deckId}`} label="Leave the session (answers are not saved)" />
        <p className="text-sm text-foreground/60 tabular-nums" aria-live="polite">
          {isReplay ? `Replay · ${state.queue.length} left` : `Card ${answeredIds.size + 1} of ${cards.length}`}
        </p>
        <span className="size-9" aria-hidden="true" />
      </div>

      <div className="mt-4 flex min-h-96 flex-col rounded-xl border border-foreground/15 p-6">
        <p className="text-center text-lg font-medium break-words whitespace-pre-wrap">{current.front}</p>
        {state.revealed && (
          <>
            <hr className="my-6 border-foreground/15" />
            <p className="text-center break-words whitespace-pre-wrap text-foreground/80">{current.back}</p>
          </>
        )}
        <div className="mt-auto flex justify-center gap-2 pt-8">
          {state.revealed ? (
            <>
              <button type="button" onClick={() => answer("AGAIN")} className={buttonClass} title="Shortcut: 1">
                Again
              </button>
              <button type="button" onClick={() => answer("PASS")} className={primaryClass} title="Shortcut: 2">
                Pass
              </button>
            </>
          ) : (
            <button type="button" onClick={reveal} className={primaryClass} title="Shortcut: Space">
              Show Answer
            </button>
          )}
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-foreground/50">
        {state.revealed ? "Again replays the card after the others. Press 1 for Again, 2 for Pass." : "Press Space to show the answer."}
      </p>
    </section>
  );
}

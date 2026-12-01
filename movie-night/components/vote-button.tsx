"use client"; // State and a click handler: it runs in the browser

import { useState } from "react";

// POST /api/votes. The movie page is static, so the count is not on it:
// the button shows the count sent back by the server.
export function VoteButton({ movieId }: { movieId: number }) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function vote() {
    setPending(true);
    setMessage(null);
    try {
      const res = await fetch("/api/votes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ movieId }),
      });
      const body = await res.json();
      // 201: { movieId, count }. Anything else: { error }
      setMessage(res.status === 201 ? `Thanks! ${body.count} votes now.` : body.error);
    } catch {
      setMessage("Network error: try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={vote}
        disabled={pending}
        className="rounded bg-zinc-900 px-4 py-2 font-semibold text-white disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {pending ? "Voting..." : "Vote for tonight"}
      </button>
      {/* aria-live: screen readers announce the result */}
      <p aria-live="polite" className="mt-2 text-sm">
        {message}
      </p>
    </div>
  );
}

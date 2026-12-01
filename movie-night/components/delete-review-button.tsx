"use client"; // A click handler: it runs in the browser

import { useRouter } from "next/navigation";
import { useState } from "react";

// DELETE /api/movies/[id]/reviews/[reviewId], then refresh the page
export function DeleteReviewButton({ movieId, reviewId }: { movieId: number; reviewId: number }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch(`/api/movies/${movieId}/reviews/${reviewId}`, { method: "DELETE" });
      // 204 has no body: do not call res.json() on it
      if (res.status === 204) router.refresh();
      else setError(((await res.json()) as { error: string }).error);
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={remove}
        disabled={pending}
        className="text-sm underline disabled:opacity-60"
      >
        {pending ? "Deleting..." : "Delete"}
      </button>
      {error && (
        <span role="alert" className="ml-2 text-sm text-red-700 dark:text-red-400">
          {error}
        </span>
      )}
    </>
  );
}

"use client"; // A form with state and a submit handler: it runs in the browser

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

type ApiError = { error: string; fields?: Record<string, string> };

const inputClass = "mt-1 block w-full rounded border px-3 py-2";

// POST /api/movies/[id]/reviews. On 201, router.refresh() asks the server for
// the page again: the handler called revalidatePath, so the list is fresh.
export function ReviewForm({ movieId }: { movieId: number }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formElement = e.currentTarget;
    const form = new FormData(formElement);
    setPending(true);
    setError(null);
    setFields({});
    try {
      const res = await fetch(`/api/movies/${movieId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author: form.get("author"),
          // A <select> gives a string: the API expects a number
          rating: Number(form.get("rating")),
          text: form.get("text"),
        }),
      });
      if (res.status === 201) {
        formElement.reset();
        router.refresh();
        return;
      }
      const body: ApiError = await res.json();
      setError(body.error);
      setFields(body.fields ?? {});
    } catch {
      setError("Network error: try again.");
    } finally {
      setPending(false);
    }
  }

  // Links an input to its error message for screen readers
  function aria(name: string) {
    return {
      id: name,
      name,
      "aria-invalid": Boolean(fields[name]),
      "aria-describedby": fields[name] ? `${name}-error` : undefined,
    };
  }

  function fieldError(name: string) {
    return (
      fields[name] && (
        <p id={`${name}-error`} className="mt-1 text-sm text-red-700 dark:text-red-400">
          {fields[name]}
        </p>
      )
    );
  }

  // noValidate: skip the checks of the browser, to see the ones of the server
  return (
    <form onSubmit={onSubmit} noValidate className="mt-4 space-y-3">
      <div>
        <label htmlFor="author" className="block font-medium">
          Your name
        </label>
        <input {...aria("author")} className={inputClass} />
        {fieldError("author")}
      </div>
      <div>
        <label htmlFor="rating" className="block font-medium">
          Rating
        </label>
        <select {...aria("rating")} defaultValue="" className={inputClass}>
          <option value="" disabled>
            Choose a rating
          </option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} / 5
            </option>
          ))}
        </select>
        {fieldError("rating")}
      </div>
      <div>
        <label htmlFor="text" className="block font-medium">
          Review
        </label>
        <textarea {...aria("text")} rows={3} className={inputClass} />
        {fieldError("text")}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-zinc-900 px-4 py-2 font-semibold text-white disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
      >
        {pending ? "Sending..." : "Post the review"}
      </button>
      <p role="alert" className="text-red-700 dark:text-red-400">
        {error}
      </p>
    </form>
  );
}

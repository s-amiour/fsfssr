"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useId, useRef, useState } from "react";
import { ApiClientError, apiFetch, fieldErrorsByName } from "@/lib/api-client";
import { AuthField } from "./auth-field";

export function DeleteAccountButton({ username, protectedAccount }: { username: string; protectedAccount: boolean }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function open() {
    setPassword("");
    setFormError(null);
    setFieldErrors({});
    dialogRef.current?.showModal();
  }

  const close = () => {
    if (!deleting) dialogRef.current?.close();
  };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDeleting(true);
    setFormError(null);
    setFieldErrors({});
    try {
      await apiFetch<void>("/api/auth/account", { method: "DELETE", body: JSON.stringify({ password }) });
      router.replace("/account/signup");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError && err.fieldErrors.length > 0) setFieldErrors(fieldErrorsByName(err.fieldErrors));
      else setFormError(err instanceof Error ? err.message : "Could not delete the account.");
      setDeleting(false);
    }
  }

  if (protectedAccount) {
    return (
      <div className="space-y-1">
        <button
          type="button"
          disabled
          className="rounded-md border border-red-500/40 px-4 py-2 text-sm font-medium text-red-600/50 disabled:cursor-not-allowed dark:text-red-400/50"
        >
          Delete account
        </button>
        <p className="text-sm text-foreground/60">The admin dev account can&apos;t be deleted, so the sample data stays safe.</p>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="rounded-md border border-red-500 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-500/10 dark:text-red-400"
      >
        Delete account
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClick={(e) => e.target === e.currentTarget && close()}
        onCancel={(e) => deleting && e.preventDefault()}
        className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-xl border border-foreground/15 bg-background p-0 text-foreground backdrop:bg-black/60"
      >
        <form onSubmit={onSubmit} noValidate className="space-y-4 p-6">
          <input type="text" name="username" value={username} autoComplete="username" readOnly hidden />
          <h2 id={titleId} className="text-base font-semibold">
            Delete your account?
          </h2>
          <p className="text-sm text-foreground/70">
            This deletes your account with all of its decks, cards and reviews, including public decks, which disappear
            from Explore. This cannot be undone.
          </p>
          <AuthField
            idPrefix="delete-"
            name="password"
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            error={fieldErrors.password}
            autoComplete="current-password"
            autoFocus
          />
          {formError && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {formError}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={close}
              disabled={deleting}
              className="rounded-md border border-foreground/15 px-4 py-2 text-sm hover:border-foreground/40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={deleting}
              className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {deleting ? "Deleting…" : "Delete account"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

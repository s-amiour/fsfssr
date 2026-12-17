"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, type KeyboardEvent, useState } from "react";
import { ApiClientError, apiFetch, fieldErrorsByName } from "@/lib/api-client";
import type { PublicUser } from "@/lib/types";
import { AuthField } from "./auth-field";

function PencilButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex size-7 items-center justify-center rounded-md text-blue-600 hover:bg-blue-500/10 dark:text-blue-400"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden="true">
        <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
        <path d="M18.4 2.6a2.1 2.1 0 1 1 3 3L12 15l-4 1 1-4Z" />
      </svg>
    </button>
  );
}

const primaryButton = "rounded-md bg-foreground px-3 py-1.5 text-sm font-medium text-background disabled:opacity-50";
const secondaryButton = "rounded-md border border-foreground/15 px-3 py-1.5 text-sm hover:border-foreground/40";
const errorText = "text-sm text-red-600 dark:text-red-400";

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function UsernameRow({ username }: { username: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(username);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function start() {
    setDraft(username);
    setError(null);
    setEditing(true);
  }

  async function save(event?: FormEvent) {
    event?.preventDefault();
    if (draft.trim() === username) {
      setEditing(false);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await apiFetch<{ user: PublicUser }>("/api/auth/account", {
        method: "PATCH",
        body: JSON.stringify({ username: draft }),
      });
      setEditing(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError && err.fieldErrors[0] ? err.fieldErrors[0].message : errorMessage(err, "Could not save the username."));
    } finally {
      setSaving(false);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      setEditing(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-foreground/60">username :</span>
        {editing ? (
          <form onSubmit={save} className="flex flex-wrap items-center gap-2">
            <input
              aria-label="Username"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKeyDown}
              disabled={saving}
              autoFocus
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={Boolean(error)}
              className="rounded-md border border-foreground/30 bg-transparent px-2 py-1 text-sm outline-none focus:border-foreground/60"
            />
            <button type="submit" disabled={saving} className={primaryButton}>
              {saving ? "Saving…" : "Save"}
            </button>
            <button type="button" onClick={() => setEditing(false)} disabled={saving} className={secondaryButton}>
              Cancel
            </button>
          </form>
        ) : (
          <>
            <span className="font-medium break-all">{username}</span>
            <PencilButton label="Edit username" onClick={start} />
          </>
        )}
      </div>
      {error && (
        <p role="alert" className={`mt-1 ${errorText}`}>
          {error}
        </p>
      )}
    </div>
  );
}

function PasswordRow({ username }: { username: string }) {
  const [editing, setEditing] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);

  function reset(open: boolean) {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setFormError(null);
    setFieldErrors({});
    setEditing(open);
    if (open) setSaved(false);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    setFieldErrors({});
    try {
      await apiFetch<{ user: PublicUser }>("/api/auth/account", {
        method: "PATCH",
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      reset(false);
      setSaved(true);
    } catch (err) {
      if (err instanceof ApiClientError && err.fieldErrors.length > 0) setFieldErrors(fieldErrorsByName(err.fieldErrors));
      else setFormError(errorMessage(err, "Could not change the password."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="text-foreground/60">password :</span>
        <span aria-hidden="true" className="tracking-widest">••••••••••••</span>
        <span className="sr-only">hidden</span>
        {!editing && <PencilButton label="Change password" onClick={() => reset(true)} />}
      </div>
      {saved && (
        <p role="status" className="mt-1 text-sm text-green-700 dark:text-green-400">
          Password updated.
        </p>
      )}
      {editing && (
        <form onSubmit={onSubmit} noValidate className="mt-3 max-w-md space-y-3">
          <input type="text" name="username" value={username} autoComplete="username" readOnly hidden />
          <AuthField
            idPrefix="account-"
            name="currentPassword"
            label="Current password"
            type="password"
            value={currentPassword}
            onChange={setCurrentPassword}
            error={fieldErrors.currentPassword}
            autoComplete="current-password"
            autoFocus
          />
          <AuthField
            idPrefix="account-"
            name="newPassword"
            label="New password"
            type="password"
            value={newPassword}
            onChange={setNewPassword}
            error={fieldErrors.newPassword}
            autoComplete="new-password"
          />
          <AuthField
            idPrefix="account-"
            name="confirmPassword"
            label="Confirm new password"
            type="password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            error={fieldErrors.confirmPassword}
            autoComplete="new-password"
          />
          {formError && (
            <p role="alert" className={errorText}>
              {formError}
            </p>
          )}
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className={primaryButton}>
              {saving ? "Saving…" : "Save password"}
            </button>
            <button type="button" onClick={() => reset(false)} disabled={saving} className={secondaryButton}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export function AccountDetails({ username }: { username: string }) {
  return (
    <div className="space-y-1 text-sm">
      <UsernameRow key={username} username={username} />
      <PasswordRow username={username} />
    </div>
  );
}

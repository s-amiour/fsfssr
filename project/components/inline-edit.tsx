"use client";

import { type KeyboardEvent, useRef, useState } from "react";

interface InlineEditProps {
  value: string;
  label: string;
  placeholder: string;
  onSave: (value: string) => Promise<void>;
  multiline?: boolean;
  className?: string;
}

export function InlineEdit({ value, label, placeholder, onSave, multiline = false, className = "" }: InlineEditProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [shown, setShown] = useState(value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cancelled = useRef(false);

  function start() {
    cancelled.current = false;
    setDraft(shown);
    setError(null);
    setEditing(true);
  }

  function cancel() {
    cancelled.current = true;
    setError(null);
    setEditing(false);
  }

  async function commit() {
    if (cancelled.current || saving) return;
    if (draft.trim() === shown.trim()) {
      setEditing(false);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(draft.trim());
      setShown(draft.trim());
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Could not save the ${label.toLowerCase()}.`);
    } finally {
      setSaving(false);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      cancel();
    } else if (event.key === "Enter" && !(multiline && event.shiftKey)) {
      event.preventDefault();
      void commit();
    }
  }

  if (editing) {
    const fieldClass = `w-full rounded-md border border-foreground/30 bg-transparent px-2 py-1 text-center outline-none focus:border-foreground/60 disabled:opacity-60 ${className}`;
    const field = {
      "aria-label": label,
      "aria-invalid": Boolean(error),
      autoFocus: true,
      disabled: saving,
      value: draft,
      onBlur: () => void commit(),
      onKeyDown,
      className: fieldClass,
    };
    return (
      <div className="w-full">
        {multiline ? (
          <textarea rows={2} {...field} onChange={(e) => setDraft(e.target.value)} />
        ) : (
          <input {...field} onChange={(e) => setDraft(e.target.value)} />
        )}
        {error && (
          <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <button
      type="button"
      onDoubleClick={start}
      onKeyDown={(e) => (e.key === "Enter" || e.key === "F2") && start()}
      title={`Double-click to edit the ${label.toLowerCase()}`}
      className={`max-w-full cursor-text rounded-md px-2 py-0.5 break-words whitespace-pre-wrap hover:bg-foreground/5 ${shown ? "" : "text-foreground/40 italic"} ${className}`}
    >
      {shown || placeholder}
    </button>
  );
}

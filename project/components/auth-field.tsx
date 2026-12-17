import type { InputHTMLAttributes } from "react";

interface AuthFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "name" | "onChange"> {
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  idPrefix?: string;
}

export function AuthField({ name, label, value, onChange, error, idPrefix = "", ...input }: AuthFieldProps) {
  const id = `${idPrefix}${name}`;
  const errorId = `${id}-error`;
  return (
    <div>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className="w-full rounded-lg border border-foreground/15 bg-transparent px-4 py-3 text-sm outline-none placeholder:text-foreground/50 focus:border-foreground/50 aria-invalid:border-red-500"
        {...input}
      />
      {error && (
        <p id={errorId} className="mt-1 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

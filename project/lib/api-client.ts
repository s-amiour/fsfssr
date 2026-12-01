export interface FieldError {
  field: string | null;
  message: string;
}

export class ApiClientError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fieldErrors: FieldError[] = [],
  ) {
    super(message);
  }
}

export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: init?.body ? { "Content-Type": "application/json", ...init.headers } : init?.headers,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiClientError("Network error. Check your connection and try again.", 0);
  }

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const message = body?.error?.message ?? `Request failed with status ${res.status}.`;
    const details = Array.isArray(body?.error?.details) ? (body.error.details as FieldError[]) : [];
    throw new ApiClientError(message, res.status, details);
  }

  return (res.status === 204 ? undefined : await res.json()) as T;
}

export function fieldErrorsByName(errors: FieldError[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const e of errors) if (e.field && !map[e.field]) map[e.field] = e.message;
  return map;
}

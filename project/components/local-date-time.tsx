"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

export function LocalDateTime({ iso, dateOnly = false }: { iso: string; dateOnly?: boolean }) {
  const onClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const text = onClient
    ? new Date(iso).toLocaleString(undefined, dateOnly ? { dateStyle: "short" } : { dateStyle: "short", timeStyle: "short" })
    : "…";
  return <time dateTime={iso}>{text}</time>;
}

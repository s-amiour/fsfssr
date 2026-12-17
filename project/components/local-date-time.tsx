"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

export function LocalDateTime({ iso }: { iso: string }) {
  const onClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const text = onClient
    ? new Date(iso).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" })
    : "…";
  return <time dateTime={iso}>{text}</time>;
}

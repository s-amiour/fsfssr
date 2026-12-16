"use client";

import { useRouter } from "next/navigation";
import { ApiClientError, apiFetch } from "@/lib/api-client";
import type { PublicDeck } from "@/lib/types";
import { InlineEdit } from "./inline-edit";

const SEPARATOR = "::";

type Field = "name" | "subject" | "description";

export function DeckHeader({ deck }: { deck: Pick<PublicDeck, "id" | "name" | "subject" | "description"> }) {
  const router = useRouter();
  const segments = deck.name.split(SEPARATOR);
  const leaf = segments[segments.length - 1];
  const parent = segments.slice(0, -1).join(SEPARATOR);

  const save = (field: Field) => async (value: string) => {
    const body = field === "name" ? { name: parent ? `${parent}${SEPARATOR}${value}` : value } : { [field]: value };
    try {
      await apiFetch<{ deck: PublicDeck }>(`/api/decks/${deck.id}`, { method: "PATCH", body: JSON.stringify(body) });
    } catch (error) {
      if (error instanceof ApiClientError && error.fieldErrors[0]) throw new Error(error.fieldErrors[0].message);
      throw error;
    }
    router.refresh();
  };

  return (
    <header className="flex flex-col items-center gap-1 text-center">
      <h1 className="flex max-w-full flex-wrap items-baseline justify-center text-2xl font-semibold tracking-tight">
        {parent && <span className="break-words text-foreground/50">{`${parent}${SEPARATOR}`}</span>}
        <InlineEdit key={leaf} value={leaf} label="Deck name" placeholder="Untitled" onSave={save("name")} />
      </h1>
      <InlineEdit
        key={`subject:${deck.subject ?? ""}`}
        value={deck.subject ?? ""}
        label="Subject"
        placeholder="Add a subject"
        onSave={save("subject")}
        className="text-sm text-foreground/60"
      />
      <InlineEdit
        key={`description:${deck.description ?? ""}`}
        value={deck.description ?? ""}
        label="Description"
        placeholder="Add a description"
        onSave={save("description")}
        multiline
        className="max-w-2xl text-sm text-foreground/70"
      />
    </header>
  );
}

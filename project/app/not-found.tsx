import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Not found",
};

export default function NotFound() {
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <p className="font-mono text-sm text-foreground/60">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">This page does not exist</h1>
      <p className="mt-2 text-sm text-foreground/60">The deck may have been deleted, or it belongs to someone else.</p>
      <Link href="/" className="mt-6 rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background">
        Back to my decks
      </Link>
    </section>
  );
}

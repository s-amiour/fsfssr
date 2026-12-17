import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Stats",
};

export default async function StatsPage() {
  await requireUser();
  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Stats</h1>
      <p className="mt-2 text-sm text-foreground/60">
        Your hourly log, today&apos;s studied cards and a yearly review heatmap will appear here once reviews are recorded.
      </p>
      <Link href="/" className="mt-6 inline-block text-sm underline underline-offset-4">
        Back to my decks
      </Link>
    </section>
  );
}

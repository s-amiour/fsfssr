import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About",
};

const code = "rounded bg-foreground/10 px-1 font-mono text-sm";

const techStack = [
  { name: "Next.js 16 (App Router)", detail: "pages, layouts and the /api route handlers" },
  { name: "React 19", detail: "Server Components by default, Client Components only for forms and toggles" },
  { name: "TypeScript 5", detail: "shared domain types for users, decks, cards and reviews" },
  { name: "Tailwind CSS 4", detail: "styling and the light and dark themes" },
  { name: "Zod 4", detail: "validation of every API request body" },
  { name: "JSON file store", detail: "the current data layer, to be replaced by PostgreSQL through Prisma" },
];

const rendering = [
  { route: "/about", strategy: "SSG", detail: "built once at build time, since nothing on it changes" },
  { route: "/explore", strategy: "ISR", detail: "static, regenerated every hour or when a public deck changes" },
  { route: "/explore/[slug]", strategy: "ISR", detail: "one static page per public deck, regenerated every 10 minutes or when the deck changes" },
  { route: "/ and /decks/[id]", strategy: "SSR", detail: "rendered on each request, because they show the owner's own decks" },
];

export default function AboutPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">About Recall</h1>
      <p className="mt-4 text-foreground/80">
        The motivation behind Recall is the constantly increasing scope of assistance that artificial intelligence can
        provide through automation. Recall was chosen because it is a relatively simple use of AI for educational
        assistance.
      </p>

      <h2 className="mt-10 text-lg font-semibold">How Recall works</h2>
      <ul className="mt-3 list-disc space-y-3 pl-5 text-foreground/80">
        <li>
          <strong>Decks hold cards.</strong> Each card has a front and a back. You create decks, add cards to them, and
          edit or delete both at any time.
        </li>
        <li>
          <strong>Decks nest with </strong>
          <code className={code}>::</code>. A name like{" "}
          <code className={code}>FSFSSR::S01: Web Rendering Strategies</code> places the deck under{" "}
          <code className={code}>FSFSSR</code>, and your decks show as a collapsible tree.
        </li>
        <li>
          <strong>Parent decks gather their children.</strong> Opening a parent deck shows its own cards together with
          the cards of every deck nested under it.
        </li>
        <li>
          <strong>Leitner boxes decide what is due.</strong> Every card sits in one of five boxes, reviewed every 1, 2,
          4, 8 or 16 days. Pass a card and it moves up a box, so you see it less often. Miss it and it goes back to box
          1.
        </li>
        <li>
          <strong>Publishing shares a deck on Explore.</strong> A deck can only be published once it, or a public deck
          under it, has at least one card. A public deck shows only the nested decks that are public as well, so
          private children stay private.
        </li>
        <li>
          <strong>Copying is planned.</strong> Copying a public deck into your own decks, so you can study and edit it,
          is coming next.
        </li>
      </ul>

      <h2 className="mt-10 text-lg font-semibold">Tech Stack</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-foreground/80">
        {techStack.map(({ name, detail }) => (
          <li key={name}>
            <strong>{name}</strong>: {detail}
          </li>
        ))}
      </ul>

      <h3 className="mt-6 font-semibold">Rendering per route</h3>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-foreground/80">
        {rendering.map(({ route, strategy, detail }) => (
          <li key={route}>
            <code className={code}>{route}</code> <strong>{strategy}</strong>: {detail}
          </li>
        ))}
      </ul>

      <p className="mt-10">
        <Link href="/explore" className="font-medium underline underline-offset-4">
          Browse public decks
        </Link>
      </p>
    </article>
  );
}

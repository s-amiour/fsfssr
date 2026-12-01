import Link from "next/link";

export default function ExploreLayout({ children }: LayoutProps<"/explore">) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8">
      <div className="mb-6 rounded-lg border border-foreground/10 bg-foreground/[0.03] px-4 py-3">
        <Link href="/explore" className="text-sm font-semibold tracking-tight">
          Explore
        </Link>
        <p className="text-sm text-foreground/60">Public decks shared by the community. Copy one to start studying it.</p>
      </div>
      {children}
    </div>
  );
}

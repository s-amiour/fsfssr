export default function DeckLoading() {
  return (
    <div className="mx-auto w-full max-w-5xl animate-pulse px-4 py-8" aria-busy="true" aria-label="Loading deck">
      <div className="h-4 w-24 rounded bg-foreground/10" />
      <div className="mt-4 h-7 w-64 rounded bg-foreground/10" />
      <div className="mt-2 h-4 w-40 rounded bg-foreground/10" />
      <div className="mt-8 space-y-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="h-20 rounded-lg bg-foreground/10" />
        ))}
      </div>
    </div>
  );
}

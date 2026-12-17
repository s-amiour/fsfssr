export default function StudyLoading() {
  return (
    <div className="mx-auto w-full max-w-3xl animate-pulse px-4 py-8" aria-busy="true" aria-label="Loading study session">
      <div className="mx-auto h-4 w-24 rounded bg-foreground/10" />
      <div className="mt-4 h-96 rounded-xl bg-foreground/10" />
    </div>
  );
}

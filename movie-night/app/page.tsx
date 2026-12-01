import { Suspense } from "react";
import { TopMovies } from "@/components/top-movies";

// SSR: the data layer reads files, not fetch, so the strategy comes from the
// route config. Rendered on every request (ƒ in the build output).
export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="mx-auto w-full max-w-2xl p-8">
      <h1 className="text-3xl font-bold">Movie Night</h1>
      <p className="mt-2">Pick the movie for our next movie night.</p>
      <section aria-labelledby="top-3" className="mt-8">
        <h2 id="top-3" className="text-xl font-semibold">
          Tonight&apos;s top 3
        </h2>
        {/* Streaming: the server sends the page and the fallback at once,
            then the list when TopMovies has its data */}
        <Suspense fallback={<p className="mt-3" role="status">Counting the votes...</p>}>
          <TopMovies />
        </Suspense>
      </section>
    </main>
    </div>
  );
}

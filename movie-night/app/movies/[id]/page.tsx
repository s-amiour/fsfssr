import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteReviewButton } from "@/components/delete-review-button";
import { ReviewForm } from "@/components/review-form";
import { ShortlistButton } from "@/components/shortlist-button";
import { VoteButton } from "@/components/vote-button";
import { getMovie, getMovies, getReviews, parseId } from "@/lib/movies";

// Only the ids returned by generateStaticParams exist: any other id is a 404
export const dynamicParams = false;

// SSG: runs at build time, one HTML page per movie (● in the build output)
export async function generateStaticParams() {
  const movies = await getMovies();
  return movies.map((movie) => ({ id: String(movie.id) }));
}

export async function generateMetadata({
  params,
}: PageProps<"/movies/[id]">): Promise<Metadata> {
  const id = parseId((await params).id);
  const movie = id === null ? undefined : await getMovie(id);
  if (!movie) return {};
  return { title: movie.title };
}

export default async function MoviePage({ params }: PageProps<"/movies/[id]">) {
  const id = parseId((await params).id);
  const movie = id === null ? undefined : await getMovie(id);
  if (!movie) notFound();

  // Read on the server, in the static page: a write calls revalidatePath to rebuild it
  const reviews = await getReviews(movie.id);

  return (
    <main className="mx-auto w-full max-w-2xl p-8">
      <h1 className="text-3xl font-bold">{movie.title}</h1>
      <p className="mt-2">
        {movie.year} · {movie.genre} · {movie.minutes} min
      </p>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        Rendered at {new Date().toISOString()}
      </p>
      <ShortlistButton movieTitle={movie.title} />
      <VoteButton movieId={movie.id} />
      <section aria-labelledby="reviews" className="mt-8">
        <h2 id="reviews" className="text-xl font-semibold">
          Reviews ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <p className="mt-2">No review yet. Be the first.</p>
        ) : (
          <ul className="mt-2 space-y-3">
            {reviews.map((review) => (
              <li key={review.id} className="rounded border p-3">
                <p className="font-semibold">
                  {review.author}, {review.rating} / 5
                </p>
                <p className="mt-1">{review.text}</p>
                <DeleteReviewButton movieId={movie.id} reviewId={review.id} />
              </li>
            ))}
          </ul>
        )}
        <ReviewForm movieId={movie.id} />
      </section>
      <Link href="/movies" className="mt-6 block w-fit underline">
        Back to all movies
      </Link>
    </main>
  );
}

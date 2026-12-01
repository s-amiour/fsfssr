# Lab 5: Reflection

## Lab 5, part 1

1. Why does `/api/movies/abc` answer 400, and `/api/movies/99` answer 404? What does the difference tell the client?
> `abc` fails `parseId`, so the request itself is malformed => 400 Bad Request. `99` is valid type, but does not exist => 404 Not Found. A 400 tells the client to fix its request, because retrying it as it is will never work. A 404 means request is fine, but resource doesn't exist yet.

2. The home page needs the votes. Why does `TopMovies` call `getVotes()` from `lib/`, and not `fetch("http://localhost:3000/api/votes")`?
> `TopMovies` already runs on the server, so it can call the data layer directly. Calling its own API would just add a round trip to itself, with serialization twice. It would need an absolute URL that changes per environment (localhost, Docker, prod). fetch wouldn't work at build time either, because no server is running then.

3. In Lab 4, `/movies-client` needed `NEXT_PUBLIC_MOVIES_API_URL`, and the API had to allow its origin (CORS). Why not any more? And what does `curl -i -X POST http://localhost:3000/api/movies` answer, and why?
>  `/api/movies` is now on the same origin as the page, so the browser uses a relative URL (`/api/movies`). There's no cross-origin request => no CORS,  no address to copy into the bundle => no `NEXT_PUBLIC_` variable. `curl -X POST` answers 405 Method Not Allowed with an empty body because the `route.ts` only exports `GET`; does not export `POST`.

## Lab 5, part 2

1. The form of `/movies/2` only sends a rating from 1 to 5. Why does the API still validate the rating? Give a command that sends a rating of 7 without the form.
> The form only protects users of the page. Anyone can call the API directly with curl, a script or DevTools, so the server must check every body itself: `curl -i -X POST -H "Content-Type: application/json" -d '{"author":"Sam","rating":7,"text":"Great dream heist."}' http://localhost:3000/api/movies/2/reviews` => 422, `fields.rating`.

2. `/movies/2` is static. What happens to a new review without `revalidatePath`, and what does `router.refresh()` do, and not do?
> Without `revalidatePath`, the review is saved in `reviews.json`, but `/movies/2` keeps serving the HTML from the last build, so the review doesn't appear. `router.refresh()` asks the server for a new RSC payload of the current route and merges it without a full reload, keeping client state such as inputs and scroll. It does not invalidate the server cache. Without `revalidatePath`, it would just fetch the same stale page.

3. In session 9, Prisma replaces `data/*.json`. Which files of Movie Night change, and which do not?
> Only the data layer changes: `lib/movies.ts`, plus new files `prisma/schema.prisma`, a seed script, `lib/prisma.ts` and `DATABASE_URL` in `.env`. `data/*.json` and `reset-data.mjs` are replaced by the seed. Nothing else changes: the Route Handlers, `lib/http.ts`, `lib/validate.ts`, the pages and the Client Components, because they only call the functions of `lib/movies.ts`, whose signatures stay the same.

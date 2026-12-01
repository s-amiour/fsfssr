# Lab 5: Reflection

## Lab 5, part 1

1. Why does `/api/movies/abc` answer 400, and `/api/movies/99` answer 404? What does the difference tell the client?
> `abc` fails `parseId`, so the request itself is malformed => 400 Bad Request. `99` is valid type, but does not exist => 404 Not Found. A 400 tells the client to fix its request, because retrying it as it is will never work. A 404 means request is fine, but resource doesn't exist yet.

2. The home page needs the votes. Why does `TopMovies` call `getVotes()` from `lib/`, and not `fetch("http://localhost:3000/api/votes")`?
> `TopMovies` already runs on the server, so it can call the data layer directly. Calling its own API would just add a round trip to itself, with serialization twice. It would need an absolute URL that changes per environment (localhost, Docker, prod). fetch wouldn't work at build time either, because no server is running then.

3. In Lab 4, `/movies-client` needed `NEXT_PUBLIC_MOVIES_API_URL`, and the API had to allow its origin (CORS). Why not any more? And what does `curl -i -X POST http://localhost:3000/api/movies` answer, and why?
>  `/api/movies` is now on the same origin as the page, so the browser uses a relative URL (`/api/movies`). There's no cross-origin request => no CORS,  no address to copy into the bundle => no `NEXT_PUBLIC_` variable. `curl -X POST` answers 405 Method Not Allowed with an empty body because the `route.ts` only exports `GET`; does not export `POST`.

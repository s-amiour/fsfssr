# Lab 4: Reflection

## Lab 4, part 1

1. After `npm run build` with the API running, the terminal of the API shows 7 calls. Which calls are they? `generateMetadata` and the page of a movie both call `getMovie`: why does the API receive only one call for each movie?
> Build calls. One `GET /api/movies` comes from `generateStaticParams`. The other six are `GET /api/movies/:id`, one for each prerendered movie page. `/movies` was still `force-dynamic`, so it made no call. `generateMetadata` and the page call `fetch` with the same URL and options during the same render. Next.js memoizes that request, so the API is called only once for each movie.
2. In break 3, where did the value of `MOVIES_API_KEY` end up, who can read it, and where should the key be used instead?
> The key was written into the prerendered HTML (`.next/server/app/movies/*.html`). Wasn't in the JS bundle. Every visitor gets that HTML, so anyone can read the key with View Source. The key should only be used on the server, in a `server-only` module like `lib/movies.ts`, for example as a header on the API `fetch`.
3. Explain in your own words why Next.js refuses a function as a prop (break 1) and a `server-only` import in a Client Component (break 2).
> Props from a Server Component are serialized into the RSC payload, which is data only. A function is code that runs in the server's scope, so it can't be serialized and sent to the browser. A Client Component and its imports are bundled for the browser. Server-only code (secrets, env, ) would leak or break there, so `server-only` makes the build fail.

## Lab 4, part 2
1. 
| Page | Strategy | `fetch` option | Expected | Real build | Why |
|---|---|---|---|---|---|
| `/` | SSR + streaming | `no-store` | ƒ | ƒ | Live votes must be fresh on every request |
| `/movies` | ISR | `revalidate: 10` | ○ 10s | ○ 10s 1y | The list changes rarely, and up to 10 s of delay is fine |
| `/movies/[id]` | SSG | `force-cache` | ● | ● | Fixed set of ids (`dynamicParams = false`), data doesn't change |
| `/movies-client` | CSR | browser `fetch` | ○ | ○ | Comparison only: the HTML is an empty shell |

2. After `rm -rf .next/cache`, the build makes 8 calls to the API. Which calls are they?
> `/api/movies` is called twice, once with `force-cache` (`generateStaticParams`) and once with `revalidate: 10` (the `/movies` page). Different options mean different cache entries. The other six are one `/api/movies/:id` for each movie.
3. The home page took about 2.5 s without `<Suspense>`, then 2.5 s with it, then 1.5 s with `Promise.all`. What does each change improve: the first byte, the total, or both? Why?
> Without anything, both first byte and total are about 2.5 s. `<Suspense>` only improves the **first byte** (under 0.1 s): the shell and fallback are sent right away. The total stays 2.5 s because the two awaits are still sequential. `Promise.all` only improves the **total**: it becomes max(1, 1.5) = 1.5 s. Together they improve both.
4. **API down:**

| Page | What you see | Why |
|---|---|---|
| `/movies` | Works, old list | ISR: the last good version is served, and the failed regeneration is ignored |
| `/movies/2` | Works | SSG: HTML built at build time, no call at runtime |
| `/` | Title + "Counting the votes...", then an error | SSR: the shell was already streamed with status 200, then `TopMovies` throws `fetch failed` |
| `/movies-client` | "Loading movies..." then the error message | CSR: the browser's `fetch` fails and the `catch` sets `failed` |

A build with the API down fails: `generateStaticParams` and the prerendered pages fetch during the build (`ECONNREFUSED`).

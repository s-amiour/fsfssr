# Recall

Turn your notes into flashcard decks and study them with a Leitner box. Next.js 16 (App Router), React 19, TypeScript, Tailwind 4.

## Getting started

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Data lives in `data/*.json` until the database arrives; the API writes to these files. Restore the sample data with `git checkout data`.

Authentication is not wired yet: every request acts as user `1`.

## API

All bodies are JSON. Responses never include `ownerId`.

| Method | URL | Body | Success | Errors |
| --- | --- | --- | --- | --- |
| `GET` | `/api/decks` | none | `200` `{ decks }` | `500` |
| `POST` | `/api/decks` | `{ name, subject, isPublic? }` | `201` `{ deck }` | `400` malformed JSON, `422` invalid body or duplicate name, `500` |
| `GET` | `/api/decks/[id]/due` | none | `200` `{ deck, cards }` | `400` bad id, `404` unknown or not your deck, `500` |
| `POST` | `/api/decks/[id]/cards` | `{ question, answer }` | `201` `{ card }` | `400` bad id or malformed JSON, `404` unknown or not your deck, `422` invalid body, `500` |
| `DELETE` | `/api/cards/[id]` | none | `204` | `400` bad id, `404` unknown or not your card, `500` |

Rules:

- `name` uses `::` to nest decks, e.g. `FSFSSR::S03: Server Components`. Parts are trimmed and must be non-empty; names are unique per user, case-insensitive.
- `isPublic` defaults to `false`; a public deck gets a unique `slug` and appears on `/explore`.
- `GET /api/decks/[id]/due` returns the cards with `dueAt` in the past, nested decks included, oldest first.
- New cards start in box `1` and are due immediately.

Every error has the same shape. `details` is only present on `422`, and a `500` never shows internal details:

```json
{ "error": { "code": "VALIDATION_FAILED", "message": "The request body is invalid.", "details": [{ "field": "name", "message": "Name is required." }] } }
```

Codes: `BAD_REQUEST` (400), `NOT_FOUND` (404), `VALIDATION_FAILED` (422), `INTERNAL_ERROR` (500).

### Try it

With `npm run dev` running, on fresh sample data (the deck created below gets id `7`):

```bash
curl -i http://localhost:3000/api/decks
curl -i -X POST http://localhost:3000/api/decks -H "Content-Type: application/json" -d '{"name":"FSFSSR::S03: Server Components","subject":"Web development","isPublic":true}'
curl -i http://localhost:3000/api/decks/1/due
curl -i -X POST http://localhost:3000/api/decks/7/cards -H "Content-Type: application/json" -d '{"question":"Where does a Server Component run?","answer":"Only on the server."}'
curl -i -X DELETE http://localhost:3000/api/cards/19
```

Error cases:

```bash
curl -i -X POST http://localhost:3000/api/decks -H "Content-Type: application/json" -d '{"name":'
curl -i -X POST http://localhost:3000/api/decks -H "Content-Type: application/json" -d '{"name":"A:: ::B","subject":""}'
curl -i http://localhost:3000/api/decks/abc/due
curl -i http://localhost:3000/api/decks/999/due
```

### Where the routes are used

- `/decks/new` loads `GET /api/decks` to pick a parent deck, then sends `POST /api/decks` and opens the new deck.
- `/decks/[id]` loads `GET /api/decks/[id]/due` for the "Due now" panel, adds cards with `POST /api/decks/[id]/cards` and deletes them with `DELETE /api/cards/[id]`, then refreshes with `router.refresh()`.
- Pages read data through `lib/` directly and never fetch their own API.

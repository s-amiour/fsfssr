# Recall

Turn your notes into flashcard decks and study them with a Leitner box. Next.js 16 (App Router), React 19, TypeScript, Tailwind 4.

## Getting started

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Data lives in `data/*.json` until the database arrives; the API writes to these files. Restore the sample data with `git checkout data`.

Authentication is not wired yet: every request acts as the sample user `3f0c2a8e-6b1d-4c7a-9e52-8d4b1f6a7c30`.

## Data model

| Entity | Fields |
| --- | --- |
| User | `id` (UUID), `name`, `email`, `createdAt` |
| Deck | `id` (integer), `ownerId` (User UUID), `name` (`::` path), `subject` (optional), `description` (optional), `isPublic`, `slug` (set when public), `createdAt` |
| Card | `id` (integer), `deckId` (integer), `front`, `back`, `box` (1 to 5) |

`reviews.json` is kept for the future stats page.

## API

All bodies are JSON. Responses never include `ownerId`.

| Method | URL | Body | Success | Errors |
| --- | --- | --- | --- | --- |
| `GET` | `/api/decks` | none | `200` `{ decks }` | `500` |
| `POST` | `/api/decks` | `{ name, subject?, description? }` | `201` `{ deck }` | `400` malformed JSON, `422` invalid body, duplicate name or `isPublic: true`, `500` |
| `PATCH` | `/api/decks/[id]` | `{ name?, subject?, description?, isPublic? }` (at least one) | `200` `{ deck }` | `400` bad id or malformed JSON, `404` unknown or not your deck, `422` invalid body, moved to another parent, duplicate name or publishing a deck with no cards, `500` |
| `DELETE` | `/api/decks/[id]` | none | `204` | `400` bad id, `404` unknown or not your deck, `500` |
| `POST` | `/api/decks/[id]/cards` | `{ front, back }` | `201` `{ card }` | `400` bad id or malformed JSON, `404` unknown or not your deck, `422` invalid body, `500` |
| `PATCH` | `/api/cards/[id]` | `{ front?, back? }` (at least one) | `200` `{ card }` | `400` bad id or malformed JSON, `404` unknown or not your card, `422` invalid body, `500` |
| `DELETE` | `/api/cards/[id]` | none | `204` | `400` bad id, `404` unknown or not your card, `500` |

Rules:

- `name` uses `::` to nest decks, e.g. `FSFSSR::S03: Server Components`. Parts are trimmed and must be non-empty; names are unique per user, case-insensitive.
- Every level of a name is a real deck: creating `A::B::C` also creates `A` and `A::B` as private decks if they are missing, and reuses an existing parent's casing (`fsfssr::X` becomes `FSFSSR::X`).
- A deck page shows its own cards plus the cards of every deck nested under it. On `/explore`, a public deck only includes nested decks that are public, and a private nested deck hides everything under it (`A` public, `A::B` private, `A::B::C` public: `A` shows only its own cards).
- `subject` (up to 80 characters) and `description` (up to 500) are optional. They are trimmed, and an empty string or `null` clears them.
- `PATCH` can only change the last part of `name` (`FSFSSR::S01` to `FSFSSR::Session 1`); nested decks are renamed with it. A public deck keeps its `slug` when renamed.
- `DELETE` removes the deck, every deck nested under it, their cards and their reviews.
- Decks are created private. `PATCH { "isPublic": true }` publishes one and gives it a unique `slug`, kept when it is unpublished or renamed. Publishing needs at least one card (its own or a public nested deck's), so `POST` refuses `isPublic: true`.
- `/explore` and `/explore/[slug]` only show public decks with at least one card: a public deck whose last card is deleted is hidden until it gets one again. Card changes, publish and unpublish revalidate `/explore` and the deck's public page.
- New cards start in box `1`.

Every error has the same shape. `details` is only present on `422`, and a `500` never shows internal details:

```json
{ "error": { "code": "VALIDATION_FAILED", "message": "The request body is invalid.", "details": [{ "field": "name", "message": "Name is required." }] } }
```

Codes: `BAD_REQUEST` (400), `NOT_FOUND` (404), `VALIDATION_FAILED` (422), `INTERNAL_ERROR` (500).

### Try it

With `npm run dev` running, on fresh sample data (the deck created below gets id `11`):

```bash
curl -i http://localhost:3000/api/decks
curl -i -X POST http://localhost:3000/api/decks -H "Content-Type: application/json" -d '{"name":"FSFSSR::S03: Server Components","subject":"React"}'
curl -i -X POST http://localhost:3000/api/decks/11/cards -H "Content-Type: application/json" -d '{"front":"Where does a Server Component run?","back":"Only on the server."}'
curl -i -X PATCH http://localhost:3000/api/decks/11 -H "Content-Type: application/json" -d '{"isPublic":true}'
curl -i -X PATCH http://localhost:3000/api/cards/19 -H "Content-Type: application/json" -d '{"back":"Only on the server, never in the browser."}'
curl -i -X DELETE http://localhost:3000/api/cards/19
curl -i -X PATCH http://localhost:3000/api/decks/11 -H "Content-Type: application/json" -d '{"name":"FSFSSR::S03: RSC","subject":"React Server Components"}'
curl -i -X DELETE http://localhost:3000/api/decks/11
```

Error cases:

```bash
curl -i -X POST http://localhost:3000/api/decks -H "Content-Type: application/json" -d '{"name":'
curl -i -X POST http://localhost:3000/api/decks -H "Content-Type: application/json" -d '{"name":"A:: ::B"}'
curl -i -X PATCH http://localhost:3000/api/cards/abc -H "Content-Type: application/json" -d '{}'
curl -i -X PATCH http://localhost:3000/api/cards/999 -H "Content-Type: application/json" -d '{"front":"x"}'
```

### Where the routes are used

- `/` shows each deck's subject next to its name; hovering the name shows the description.
- `/decks/new` loads `GET /api/decks` to pick a parent deck, then sends `POST /api/decks` (with the optional subject and description) and opens the new deck.
- `/decks/[id]` renames the deck, its subject or its description on double-click (Enter saves, Escape cancels) with `PATCH /api/decks/[id]`, and deletes the deck (after a confirm) with `DELETE /api/decks/[id]`, then goes back to `/`.
- `/decks/[id]` adds cards with `POST /api/decks/[id]/cards`, edits them in a modal with `PATCH /api/cards/[id]` and deletes them (after a confirm) with `DELETE /api/cards/[id]`, then refreshes with `router.refresh()`.
- `/decks/[id]` publishes or unpublishes the deck with `PATCH /api/decks/[id]` `{ isPublic }`; the button is disabled while the deck has no card to show.
- `/explore` shows each published deck's name (last part of the path), `subject · N cards` and description; `/explore/[slug]` shows the full path, the same line, the description and the cards (front, click for the back).
- Pages read data through `lib/` directly and never fetch their own API.

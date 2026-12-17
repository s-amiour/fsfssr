# Recall

Turn your notes into flashcard decks and study them with a Leitner box. Next.js 16 (App Router), React 19, TypeScript, Tailwind 4.

## Getting started

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Data lives in `data/*.json` until the database arrives; the API writes to these files. Restore the sample data with `git checkout data`.

Log in with the dev account `admin` / `admin`, which owns the sample decks, or create an account at `/account/signup`. The `admin` account is for development only: its password skips the password rules and it cannot be deleted.

`SESSION_SECRET` signs the session cookie. Development uses a built-in fallback; `npm run build && npm start` (production) needs one:

```bash
cp .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"   # paste into SESSION_SECRET
```

## Authentication

- Sign up at `/account/signup` (username, password, confirm password), log in at `/account/login`, manage the account at `/account`.
- Passwords are hashed with Node's `crypto.scrypt` and a random 16-byte salt per user, stored as `scrypt$<salt>$<key>`. The hash never leaves the server.
- The session is an `httpOnly`, `SameSite=Lax` cookie (`Secure` in production) named `recall_session`, holding `userId.expiresAt.signature` signed with HMAC-SHA256. It lasts 7 days.
- `proxy.ts` checks the cookie on `/`, `/decks/*`, `/stats`, `/account` and the deck, card and account APIs: pages redirect to `/account/login?next=<path>` and APIs answer `401`. Pages and routes also load the user from `users.json` (`requireUser`, `requireApiUser`), so a deleted user's cookie stops working. `/explore` and `/about` stay public.
- Sign up logs you in and opens `/`. Log in goes back to `next` (same-site paths only) or `/`. A logged-in visitor on `/account/login` or `/account/signup` is sent to `/`.
- Log out is only on `/account`. There is no password reset: change the password from `/account`.
- Pages live in two route groups: `(app)` has the navbar, `(auth)` (log in, sign up) has a header with Recall and a button to the other page.

## Data model

| Entity | Fields |
| --- | --- |
| User | `id` (UUID), `username` (unique, case-insensitive), `passwordHash`, `createdAt` |
| Deck | `id` (integer), `ownerId` (User UUID), `name` (`::` path), `subject` (optional), `description` (optional), `isPublic`, `slug` (set when public), `createdAt` |
| Card | `id` (integer), `deckId` (integer), `front`, `back`, `box` (1 to 5) |
| StudySession | `id` (integer), `deckId` (integer), `userId` (User UUID), `points`, `cardCount`, `finishedAt` |
| Review | `id` (integer), `cardId` (integer), `userId` (User UUID), `sessionId` (StudySession id, `null` for the sample reviews), `result` (`PASS` or `AGAIN`), `reviewedAt` |

`sessions.json` gets one row per finished study session and `reviews.json` one row per answer in it. `box` is not used yet: studying never changes it.

## API

All bodies are JSON. Responses never include `ownerId` or `passwordHash`. Every route except sign up, log in and log out needs the session cookie and answers `401` without it.

| Method | URL | Body | Success | Errors |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/signup` | `{ username, password, confirmPassword }` | `201` `{ user }`, sets the cookie | `400` malformed JSON, `422` invalid body, mismatched confirmation or taken username, `500` |
| `POST` | `/api/auth/login` | `{ username, password }` | `200` `{ user }`, sets the cookie | `400` malformed JSON, `401` wrong username or password, `422` missing field, `500` |
| `POST` | `/api/auth/logout` | none | `204`, clears the cookie | `500` |
| `GET` | `/api/auth/account` | none | `200` `{ user }` | `401`, `500` |
| `PATCH` | `/api/auth/account` | `{ username }` or `{ currentPassword, newPassword, confirmPassword }` | `200` `{ user }` | `400` malformed JSON, `401`, `422` invalid body, taken username, wrong current password or mismatched confirmation, `500` |
| `DELETE` | `/api/auth/account` | `{ password }` | `204`, clears the cookie | `400` malformed JSON, `401`, `403` the `admin` account, `422` wrong password, `500` |
| `GET` | `/api/decks` | none | `200` `{ decks }` | `500` |
| `POST` | `/api/decks` | `{ name, subject?, description? }` | `201` `{ deck }` | `400` malformed JSON, `422` invalid body, duplicate name or `isPublic: true`, `500` |
| `PATCH` | `/api/decks/[id]` | `{ name?, subject?, description?, isPublic? }` (at least one) | `200` `{ deck }` | `400` bad id or malformed JSON, `404` unknown or not your deck, `422` invalid body, moved to another parent, duplicate name or publishing a deck with no cards, `500` |
| `DELETE` | `/api/decks/[id]` | none | `204` | `400` bad id, `404` unknown or not your deck, `500` |
| `POST` | `/api/decks/[id]/cards` | `{ front, back }` | `201` `{ card }` | `400` bad id or malformed JSON, `404` unknown or not your deck, `422` invalid body, `500` |
| `POST` | `/api/decks/[id]/sessions` | `{ answers: [{ cardId, result, answeredAt? }] }` | `201` `{ session }` | `400` bad id or malformed JSON, `404` unknown or not your deck, `409` the deck's cards changed during the session, `422` invalid body, an answer after a card's `PASS` or a card never passed, `500` |
| `PATCH` | `/api/cards/[id]` | `{ front?, back? }` (at least one) | `200` `{ card }` | `400` bad id or malformed JSON, `404` unknown or not your card, `422` invalid body, `500` |
| `DELETE` | `/api/cards/[id]` | none | `204` | `400` bad id, `404` unknown or not your card, `500` |

Rules:

- `username` is 3 to 32 letters, digits, `_` and `.`, trimmed, and unique regardless of case (`Admin` is taken). Log in also ignores case.
- `password` is at least 8 characters (at most 256). `confirmPassword` must match, and the error is reported on `confirmPassword`.
- Changing the password keeps you logged in. Deleting the account removes its decks, cards and reviews; its public decks leave `/explore`.
- `name` uses `::` to nest decks, e.g. `FSFSSR::S03: Server Components`. Parts are trimmed and must be non-empty; names are unique per user, case-insensitive.
- Every level of a name is a real deck: creating `A::B::C` also creates `A` and `A::B` as private decks if they are missing, and reuses an existing parent's casing (`fsfssr::X` becomes `FSFSSR::X`).
- A deck page shows its own cards plus the cards of every deck nested under it. On `/explore`, a public deck only includes nested decks that are public, and a private nested deck hides everything under it (`A` public, `A::B` private, `A::B::C` public: `A` shows only its own cards).
- `subject` (up to 80 characters) and `description` (up to 500) are optional. They are trimmed, and an empty string or `null` clears them.
- `PATCH` can only change the last part of `name` (`FSFSSR::S01` to `FSFSSR::Session 1`); nested decks are renamed with it. A public deck keeps its `slug` when renamed.
- `DELETE` removes the deck, every deck nested under it, their cards and their reviews.
- Decks are created private. `PATCH { "isPublic": true }` publishes one and gives it a unique `slug`, kept when it is unpublished or renamed. Publishing needs at least one card (its own or a public nested deck's), so `POST` refuses `isPublic: true`.
- `/explore` and `/explore/[slug]` only show public decks with at least one card: a public deck whose last card is deleted is hidden until it gets one again. Card changes, publish and unpublish revalidate `/explore` and the deck's public page.
- New cards start in box `1`.
- A study session covers the deck's own cards and its nested decks' cards. `answers` lists every answer in the order given: each card needs zero or more `AGAIN` then exactly one `PASS`, and every card must be there. The server computes the score: `1` point for a card passed on the first try, `0.5` for a card passed after `AGAIN`. The grade is `points/cardCount`, like `3.5/4`. `answeredAt` is optional and capped at the time the session is saved.
- Deleting a deck also deletes its sessions; deleting a card deletes its reviews but keeps the sessions it was part of.

Every error has the same shape. `details` is only present on `422`, and a `500` never shows internal details:

```json
{ "error": { "code": "VALIDATION_FAILED", "message": "The request body is invalid.", "details": [{ "field": "name", "message": "Name is required." }] } }
```

Codes: `BAD_REQUEST` (400), `UNAUTHORIZED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404), `CONFLICT` (409), `VALIDATION_FAILED` (422), `INTERNAL_ERROR` (500).

### Try it

With `npm run dev` running, on fresh sample data (the deck created below gets id `11`). `-c` and `-b` keep the session cookie in `cookies.txt`:

```bash
curl -i -c cookies.txt -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d '{"username":"admin","password":"admin"}'
curl -i -b cookies.txt http://localhost:3000/api/decks
curl -i -b cookies.txt -X POST http://localhost:3000/api/decks -H "Content-Type: application/json" -d '{"name":"FSFSSR::S03: Server Components","subject":"React"}'
curl -i -b cookies.txt -X POST http://localhost:3000/api/decks/11/cards -H "Content-Type: application/json" -d '{"front":"Where does a Server Component run?","back":"Only on the server."}'
curl -i -b cookies.txt -X PATCH http://localhost:3000/api/decks/11 -H "Content-Type: application/json" -d '{"isPublic":true}'
curl -i -b cookies.txt -X POST http://localhost:3000/api/decks/2/sessions -H "Content-Type: application/json" -d '{"answers":[{"cardId":5,"result":"PASS"},{"cardId":6,"result":"AGAIN"},{"cardId":7,"result":"PASS"},{"cardId":6,"result":"PASS"}]}'
curl -i -b cookies.txt -X PATCH http://localhost:3000/api/cards/19 -H "Content-Type: application/json" -d '{"back":"Only on the server, never in the browser."}'
curl -i -b cookies.txt -X DELETE http://localhost:3000/api/cards/19
curl -i -b cookies.txt -X PATCH http://localhost:3000/api/decks/11 -H "Content-Type: application/json" -d '{"name":"FSFSSR::S03: RSC","subject":"React Server Components"}'
curl -i -b cookies.txt -X DELETE http://localhost:3000/api/decks/11
curl -i -X POST http://localhost:3000/api/auth/signup -H "Content-Type: application/json" -d '{"username":"jane.doe","password":"correct horse","confirmPassword":"correct horse"}'
```

Error cases:

```bash
curl -i -b cookies.txt -X POST http://localhost:3000/api/decks -H "Content-Type: application/json" -d '{"name":'
curl -i -b cookies.txt -X POST http://localhost:3000/api/decks -H "Content-Type: application/json" -d '{"name":"A:: ::B"}'
curl -i -b cookies.txt -X PATCH http://localhost:3000/api/cards/abc -H "Content-Type: application/json" -d '{}'
curl -i -b cookies.txt -X PATCH http://localhost:3000/api/cards/999 -H "Content-Type: application/json" -d '{"front":"x"}'
curl -i -b cookies.txt -X POST http://localhost:3000/api/decks/2/sessions -H "Content-Type: application/json" -d '{"answers":[{"cardId":5,"result":"PASS"}]}'   # 409: cards 6 and 7 missing
curl -i -X POST http://localhost:3000/api/auth/signup -H "Content-Type: application/json" -d '{"username":"ADMIN","password":"12345678","confirmPassword":"1234567"}'
curl -i -b cookies.txt -X DELETE http://localhost:3000/api/auth/account -H "Content-Type: application/json" -d '{"password":"admin"}'
curl -i http://localhost:3000/api/decks   # no cookie: 401
```

### Where the routes are used

- `/` shows each deck's subject next to its name; hovering the name shows the description.
- `/decks/new` loads `GET /api/decks` to pick a parent deck, then sends `POST /api/decks` (with the optional subject and description) and opens the new deck.
- `/decks/[id]` renames the deck, its subject or its description on double-click (Enter saves, Escape cancels) with `PATCH /api/decks/[id]`, and deletes the deck (after a confirm) with `DELETE /api/decks/[id]`, then goes back to `/`.
- `/decks/[id]` adds cards with `POST /api/decks/[id]/cards`, edits them in a modal with `PATCH /api/cards/[id]` and deletes them (after a confirm) with `DELETE /api/cards/[id]`, then refreshes with `router.refresh()`.
- `/decks/[id]` publishes or unpublishes the deck with `PATCH /api/decks/[id]` `{ isPublic }`; the button is disabled while the deck has no card to show.
- `/decks/[id]` shows the deck's study stats (Total, Last Taken, Last Grade, Average, or "Not studied yet") and a Study button, disabled while the deck has no cards.
- `/decks/[id]/study` shows one card at a time (front, then the back after Show Answer). Again replays the card after the others, Pass moves on. When every card is passed it sends `POST /api/decks/[id]/sessions` once and shows the grade, Study again and a link back to the deck. Leaving midway saves nothing, and a deck with no cards sends you back to its page.
- `/explore` shows each published deck's name (last part of the path), `subject · N cards` and description; `/explore/[slug]` shows the full path, the same line, the description and the cards (front, click for the back).
- `/account/signup` and `/account/login` send `POST /api/auth/signup` and `POST /api/auth/login`, then open `/` or the page you came from.
- `/account` edits the username and password with `PATCH /api/auth/account`, logs out with `POST /api/auth/logout` and deletes the account (after a dialog that asks for the password) with `DELETE /api/auth/account`.
- Pages read data through `lib/` directly and never fetch their own API.

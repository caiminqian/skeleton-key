# Requirements: Boo Board (App A)

> Authored for this skeleton. The Kiro-generated spec → design → tasks → code
> walkthrough is gate A5 and remains **pending**; it is not claimed here.

## Purpose

A public message wall for a demo audience that arrives with no account and no
patience. A visitor posts a short message, sees it appear immediately, and sees
other visitors' messages arrive through a 5-second refresh. Abuse is bounded by
a small per-client rate limit. Restarts must never present an empty board.

## User stories

- As a visitor, I want to post without creating an account, so that showing the
  demo takes seconds.
- As a visitor with the board open, I want new posts to appear on their own, so
  that I do not have to reload.
- As the operator, I want a hard cap on posting rate, so that one client cannot
  flood the demo.
- As a judge returning after a restart, I want to see seeded content, so that the
  app never looks broken.

## Functional requirements

- **R1.** WHEN a visitor submits a message that is non-empty after trimming and
  at most 280 Unicode code points, THE SYSTEM SHALL insert it as `visible` and
  return the created record with HTTP 201.
- **R2.** WHEN a request has no message or an over-long message, THE SYSTEM
  SHALL reject it with HTTP 400 and SHALL NOT insert a row.
- **R3.** WHEN an author is omitted or blank, THE SYSTEM SHALL store
  `Anonymous`; an author is at most 40 code points.
- **R4.** WHILE the board is open, THE SYSTEM SHALL request the visible list
  every 5,000 ms and replace the rendered list with the response.
- **R5.** IF a client has already had 5 accepted posts in the current 60,000 ms
  window, THEN THE SYSTEM SHALL reject the next post with HTTP 429, include a
  `Retry-After` header, and SHALL NOT insert a row.
- **R6.** WHEN the database is empty at startup/first request, THE SYSTEM SHALL
  insert at least 8 demo posts with distinct timestamps.
- **R7.** WHEN `GET /api/posts` is called, THE SYSTEM SHALL return at most 50
  posts with `status = 'visible'`, newest first, with `Cache-Control: no-store`.
- **R8.** THE SYSTEM SHALL keep a `status` column constrained to `visible` or
  `hidden`, even though no UI changes it in this skeleton.
- **R9.** WHEN `GET /api/healthz` is called, THE SYSTEM SHALL return
  `{ ok: true, app: "boo-board" }`.
- **R10.** THE SYSTEM SHALL start with `npm install && npm run dev` from
  `apps/boo-board` alone, without building or installing Cauldron.

## Acceptance criteria

| ID | Requirement | Criterion |
|---|---|---|
| AC-1 | R1, R2 | `validatePostInput` unit tests: blank rejected, 280 code points accepted, 281 rejected. |
| AC-2 | R1, R5 | An accepted post appears in `GET /api/posts` on the next request. |
| AC-3 | R5 | Sixth post in one window returns 429 and `Retry-After`; no extra row exists. |
| AC-4 | R4 | Playwright: submit once, message becomes visible without `page.reload()`. |
| AC-5 | R6 | Delete `data/dev.sqlite`, request the page, see at least 8 seeded posts. |
| AC-6 | R9 | `curl -i localhost:3000/api/healthz` returns 200 and `"app":"boo-board"`. |
| AC-7 | R10 | In a clean clone, only `apps/boo-board` is installed; `npm run dev` answers 200. |

## Non-goals

Login, sessions, moderation UI, editing/deleting posts, images, websockets, SSE,
notifications, pagination beyond the newest 50, and multi-process rate limiting.

## Open questions

- Should hidden posts be filtered by an index-only query at larger volume?
  PENDING; irrelevant at demo size.
- Should the limiter move to SQLite if the app ever runs more than one process?
  PENDING; the current deployment is one container.

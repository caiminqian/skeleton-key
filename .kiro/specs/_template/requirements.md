# Requirements: <feature name>

> Copy this directory to `.kiro/specs/<feature>/` and fill it in before writing
> code. Keep requirements behavioral: what the system does, not how.

## Purpose

One paragraph. Who has the problem, what happens today, and why this feature is
worth the next hour.

## User stories

- As a <role>, I want <capability>, so that <outcome>.

## Functional requirements

Use EARS-style statements. One requirement per ID, no compound sentences.

- **R1.** WHEN a visitor submits a non-empty message, THE SYSTEM SHALL store it
  and return the created record.
- **R2.** WHILE the board is open, THE SYSTEM SHALL refresh the visible list
  every 5 seconds without a page reload.
- **R3.** IF a client exceeds the configured quota, THEN THE SYSTEM SHALL reject
  the request with HTTP 429 and a `Retry-After` header.

## Acceptance criteria (the writing pattern)

Every requirement gets at least one criterion in GIVEN/WHEN/THEN form. A
criterion must name an observable result and be checkable by a command, a test,
or a screenshot. Avoid "works correctly" and "is fast".

| ID | Requirement | Acceptance criterion |
|---|---|---|
| AC-1 | R1 | GIVEN an empty body, WHEN the form is submitted, THEN the button stays disabled and no row is inserted. |
| AC-2 | R1 | GIVEN a valid body, WHEN POST `/api/posts` succeeds, THEN the response is 201 and the row is visible in the next list response. |
| AC-3 | R3 | GIVEN the quota is exhausted, WHEN another post arrives in the same window, THEN the response is 429 and the stored row count is unchanged. |
| AC-4 | R2 | GIVEN two open tabs, WHEN a post is created in one, THEN the other shows it within 6 seconds. |

## Non-goals

List what a reviewer might expect but this feature deliberately does not do.

## Open questions

Anything that would change the design if answered. Mark each as PENDING or
resolved with a date.

export const MAX_BODY_LENGTH = 280;
export const MAX_AUTHOR_LENGTH = 40;

export interface PostInput {
  author: string;
  body: string;
}

export type PostValidation =
  | { ok: true; value: PostInput }
  | { ok: false; error: string };

function lengthInCodePoints(value: string): number {
  return [...value].length;
}

export function validatePostInput(input: unknown): PostValidation {
  if (typeof input !== "object" || input === null) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const record = input as Record<string, unknown>;

  if (typeof record.body !== "string") {
    return { ok: false, error: "Message is required." };
  }

  const body = record.body.trim();

  if (body === "") {
    return { ok: false, error: "Message cannot be empty." };
  }

  if (lengthInCodePoints(body) > MAX_BODY_LENGTH) {
    return { ok: false, error: `Message must be ${MAX_BODY_LENGTH} characters or fewer.` };
  }

  const rawAuthor = typeof record.author === "string" ? record.author.trim() : "";
  const author = rawAuthor === "" ? "Anonymous" : rawAuthor;

  if (lengthInCodePoints(author) > MAX_AUTHOR_LENGTH) {
    return { ok: false, error: `Name must be ${MAX_AUTHOR_LENGTH} characters or fewer.` };
  }

  return { ok: true, value: { author, body } };
}

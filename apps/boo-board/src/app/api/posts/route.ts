import { NextResponse, type NextRequest } from "next/server";
import { createRateLimiter } from "@skeleton-key/scaffold";
import { createPost, listVisiblePosts } from "@/lib/posts";
import { validatePostInput } from "@/lib/validation";

export const dynamic = "force-dynamic";

const POSTS_PER_WINDOW = 5;
const WINDOW_MS = 60_000;

// Process-local fixed-window limiter with the real clock. The pure
// invariant is covered by packages/scaffold/tests/rate-limit.pbt.test.ts.
const limiter = createRateLimiter({ limit: POSTS_PER_WINDOW, windowMs: WINDOW_MS });

function clientKey(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const firstForwarded = forwarded?.split(",")[0]?.trim();
  return firstForwarded || request.headers.get("x-real-ip") || "local";
}

function noStoreJson(body: unknown, init?: ResponseInit): NextResponse {
  const response = NextResponse.json(body, init);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function GET() {
  return noStoreJson({
    posts: listVisiblePosts(),
    serverTime: new Date().toISOString(),
  });
}

export async function POST(request: NextRequest) {
  const key = clientKey(request);
  const decision = limiter.check(key);

  if (!decision.allowed) {
    const response = noStoreJson(
      {
        error: `Slow down, ghost. Try again in ${decision.retryAfterSeconds}s.`,
        retryAfterSeconds: decision.retryAfterSeconds,
      },
      { status: 429 },
    );
    response.headers.set("Retry-After", String(decision.retryAfterSeconds));
    return response;
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 4_096) {
    return noStoreJson({ error: "Request body is too large." }, { status: 413 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return noStoreJson({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const validation = validatePostInput(payload);
  if (!validation.ok) {
    return noStoreJson({ error: validation.error }, { status: 400 });
  }

  const post = createPost(validation.value, key);
  return noStoreJson({ post }, { status: 201 });
}

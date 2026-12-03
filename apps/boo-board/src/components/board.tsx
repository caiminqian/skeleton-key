"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

interface Post {
  id: number;
  author: string;
  body: string;
  createdAt: string;
}

const POLL_INTERVAL_MS = 5_000;
const MAX_BODY_LENGTH = 280;

// Same base path the app is served under ("" standalone, "/boo-board"
// behind the reverse proxy). Next.js prefixes Link/router paths with
// basePath automatically, but not fetch(), so the API calls need it here.
const API_BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function Board() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [author, setAuthor] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [lastSync, setLastSync] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE}/api/posts`, { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`Request failed with ${response.status}`);
      }
      const data = (await response.json()) as { posts: Post[] };
      setPosts(data.posts);
      setLastSync(new Date().toLocaleTimeString());
      setError(null);
    } catch {
      setError("Could not refresh the board. Retrying in 5 seconds.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const tick = async () => {
      if (!cancelled) {
        await load();
      }
    };

    void tick();
    const timer = window.setInterval(() => {
      void tick();
    }, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [load]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE}/api/posts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ author, body }),
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(data.error ?? "Could not post that message.");
        return;
      }

      setBody("");
      await load();
    } catch {
      setError("Network error. Nothing was posted.");
    } finally {
      setSubmitting(false);
    }
  }

  const used = [...body].length;

  return (
    <section className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-purple-500/30 bg-zinc-900/70 p-4 shadow-2xl shadow-purple-950/30 backdrop-blur sm:p-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="author">
            Your name
          </label>
          <input
            id="author"
            name="author"
            value={author}
            onChange={(event) => setAuthor(event.target.value)}
            maxLength={40}
            placeholder="Name (optional)"
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-purple-400 sm:max-w-40"
          />
          <label className="sr-only" htmlFor="body">
            Your message
          </label>
          <input
            id="body"
            name="body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            maxLength={MAX_BODY_LENGTH}
            required
            placeholder="Whisper something into the void…"
            className="min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-purple-400"
          />
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-xs text-zinc-500">
            {used}/{MAX_BODY_LENGTH} · 5 posts per minute per client
          </p>
          <button
            type="submit"
            disabled={submitting || body.trim() === ""}
            className="rounded-xl bg-purple-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-purple-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting ? "Posting…" : "Post to the board"}
          </button>
        </div>

        {error ? (
          <p role="alert" className="mt-3 rounded-lg bg-red-950/60 px-3 py-2 text-sm text-red-200">
            {error}
          </p>
        ) : null}
      </form>

      <div className="flex items-center justify-between px-1 text-xs text-zinc-500">
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" aria-hidden />
          Live · refreshes every 5s
        </span>
        <span>{lastSync ? `Last sync ${lastSync}` : "Connecting…"}</span>
      </div>

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          {[0, 1, 2].map((key) => (
            <div key={key} className="h-24 animate-pulse rounded-2xl border border-zinc-800 bg-zinc-900/50" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-500">
          The board is empty. Be the first ghost to speak.
        </p>
      ) : (
        <ul className="space-y-3">
          {posts.map((post) => (
            <li
              key={post.id}
              data-testid="post-card"
              className="rounded-2xl border border-zinc-800 bg-zinc-900/55 p-4 transition hover:border-zinc-700"
            >
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm font-bold text-purple-200">{post.author}</p>
                <time className="shrink-0 text-xs text-zinc-500" dateTime={post.createdAt}>
                  {formatTime(post.createdAt)}
                </time>
              </div>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-200">
                {post.body}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

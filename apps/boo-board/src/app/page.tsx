import { Board } from "@/components/board";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-16">
      <header className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-purple-300">
          Skeleton Key · App A
        </p>
        <h1 className="text-4xl font-black tracking-tight text-zinc-50 sm:text-5xl">
          Boo Board
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-zinc-400">
          A public message wall with no login, a five-second refresh loop, and a
          per-client rate limit. Seeded content is recreated automatically when
          the database is empty, so restarts are never blank.
        </p>
      </header>

      <Board />

      <footer className="border-t border-zinc-800 pt-5 text-xs text-zinc-500">
        Free-tier demo · first load may need a cold start. Polling every 5s.
        Posts are public and stored in a single SQLite file.
      </footer>
    </main>
  );
}

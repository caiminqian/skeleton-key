"use client";

import Link from "next/link";
import { useState, type ChangeEvent, type FormEvent } from "react";

interface ImportResponse {
  ok?: boolean;
  imported?: number;
  error?: string;
}

const SAMPLE_CSV = `date,category,product,units,revenue
2026-10-31,Potions,Moonlit Elixir,4,47.96
2026-11-01,Charms,Pocket Fog,2,19.98
2026-11-01,Brooms,Hedgewitch Broom,1,79.99`;

// Same base path the app is served under ("" standalone, "/cauldron"
// behind the reverse proxy). Next.js prefixes Link/router paths with
// basePath automatically, but not fetch(), so the API call needs it here.
const API_BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function AdminPage() {
  const [token, setToken] = useState("");
  const [csv, setCsv] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "error"; message: string } | null>(null);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    setFileName(file.name);
    setCsv(await file.text());
    setStatus(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setStatus(null);

    try {
      const response = await fetch(`${API_BASE}/api/import`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ csv }),
      });
      const data = (await response.json()) as ImportResponse;

      if (!response.ok) {
        setStatus({ kind: "error", message: data.error ?? `Import failed (${response.status}).` });
        return;
      }

      setStatus({
        kind: "ok",
        message: `Imported ${data.imported ?? 0} rows. The dashboard now reads the new dataset.`,
      });
    } catch {
      setStatus({ kind: "error", message: "Network error. Nothing was imported." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-16">
      <header className="space-y-3">
        <Link href="/" className="text-xs font-semibold text-emerald-300 hover:underline">
          ← Back to dashboard
        </Link>
        <h1 className="text-3xl font-black tracking-tight text-zinc-50 sm:text-4xl">
          Admin import
        </h1>
        <p className="text-sm leading-6 text-zinc-400">
          Imports are protected by a bearer token. The token is held only in this
          page&apos;s memory and is never written to the database. In local
          development the fallback token is{" "}
          <code className="rounded bg-zinc-800 px-1.5 py-0.5 text-emerald-200">
            dev-only-change-me
          </code>
          ; production requires <code className="text-emerald-200">CAULDRON_ADMIN_TOKEN</code>.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-emerald-500/25 bg-zinc-900/60 p-5 sm:p-6"
      >
        <div>
          <label htmlFor="token" className="mb-1.5 block text-sm font-semibold text-zinc-200">
            Admin token
          </label>
          <input
            id="token"
            type="password"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            autoComplete="off"
            required
            placeholder="Bearer token"
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-emerald-400"
          />
        </div>

        <div>
          <label htmlFor="csv-file" className="mb-1.5 block text-sm font-semibold text-zinc-200">
            CSV file
          </label>
          <input
            id="csv-file"
            type="file"
            accept=".csv,text/csv"
            onChange={handleFile}
            className="block w-full cursor-pointer rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-400 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-400/15 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-emerald-200"
          />
          {fileName ? <p className="mt-1 text-xs text-zinc-500">Loaded {fileName}</p> : null}
        </div>

        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <label htmlFor="csv-text" className="text-sm font-semibold text-zinc-200">
              Or paste CSV
            </label>
            <button
              type="button"
              onClick={() => {
                setCsv(SAMPLE_CSV);
                setFileName(null);
              }}
              className="text-xs font-semibold text-emerald-300 hover:underline"
            >
              Load sample
            </button>
          </div>
          <textarea
            id="csv-text"
            value={csv}
            onChange={(event) => setCsv(event.target.value)}
            rows={9}
            spellCheck={false}
            placeholder={SAMPLE_CSV}
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs leading-5 text-zinc-200 outline-none focus:border-emerald-400"
          />
          <p className="mt-1 text-xs text-zinc-500">
            Required columns: date (YYYY-MM-DD), category, product, units, revenue.
            Maximum 5,000 rows / 2 MB.
          </p>
        </div>

        <button
          type="submit"
          disabled={busy || token.trim() === "" || csv.trim() === ""}
          className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-black text-emerald-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? "Importing…" : "Replace dataset with this CSV"}
        </button>

        {status ? (
          <p
            role={status.kind === "error" ? "alert" : "status"}
            className={
              status.kind === "error"
                ? "rounded-lg bg-red-950/60 px-3 py-2 text-sm text-red-200"
                : "rounded-lg bg-emerald-950/60 px-3 py-2 text-sm text-emerald-200"
            }
          >
            {status.message}
          </p>
        ) : null}
      </form>

      <p className="text-xs leading-5 text-zinc-500">
        The import is a single SQLite transaction: the old dataset is deleted and
        the new rows are inserted together. A failed parse leaves the previous
        data untouched.
      </p>
    </main>
  );
}

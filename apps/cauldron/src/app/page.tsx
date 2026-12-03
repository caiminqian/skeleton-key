import Link from "next/link";
import { RevenueChart } from "@/components/revenue-chart";
import { formatDate, formatUsd } from "@/lib/format";
import { getDashboardSummary } from "@/lib/sales";

export const dynamic = "force-dynamic";

export default function DashboardPage() {
  const summary = getDashboardSummary();
  const averageOrder =
    summary.orders === 0 ? 0 : Math.round(summary.revenueCents / summary.orders);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-16">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-emerald-300">
            Skeleton Key · App B
          </p>
          <h1 className="text-4xl font-black tracking-tight text-zinc-50 sm:text-5xl">Cauldron</h1>
          <p className="max-w-2xl text-sm leading-6 text-zinc-400">
            Import a CSV once, aggregate it on every request, and read one chart.
            This is the batch/read-heavy half of the scaffold; the public view is
            open and the import is protected by a bearer token.
          </p>
        </div>
        <Link
          href="/admin"
          className="shrink-0 rounded-xl border border-emerald-400/40 bg-emerald-400/10 px-4 py-2 text-sm font-bold text-emerald-200 transition hover:bg-emerald-400/20"
        >
          Admin import →
        </Link>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Revenue", value: formatUsd(summary.revenueCents) },
          { label: "Orders", value: summary.orders.toLocaleString("en-US") },
          { label: "Units", value: summary.units.toLocaleString("en-US") },
          { label: "Avg. order", value: formatUsd(averageOrder) },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-zinc-800 bg-zinc-900/55 p-4"
          >
            <p className="text-xs uppercase tracking-wider text-zinc-500">{card.label}</p>
            <p className="mt-1 text-2xl font-black tabular-nums text-zinc-50">{card.value}</p>
          </div>
        ))}
      </div>

      <RevenueChart categories={summary.categories} />

      <section className="overflow-hidden rounded-2xl border border-zinc-800">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-zinc-800 bg-zinc-900/70 px-5 py-4">
          <h2 className="text-lg font-bold text-zinc-100">Category detail</h2>
          <p className="text-xs text-zinc-500">
            {summary.source === "csv" ? "Imported CSV" : "Seeded demo data"} · updated{" "}
            {formatDate(summary.updatedAt)}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="bg-zinc-900/40 text-xs uppercase tracking-wider text-zinc-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Category</th>
                <th className="px-5 py-3 text-right font-semibold">Orders</th>
                <th className="px-5 py-3 text-right font-semibold">Units</th>
                <th className="px-5 py-3 text-right font-semibold">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {summary.categories.map((category) => (
                <tr key={category.category} className="text-zinc-300">
                  <td className="px-5 py-3 font-semibold text-emerald-100">{category.category}</td>
                  <td className="px-5 py-3 text-right tabular-nums">{category.orders}</td>
                  <td className="px-5 py-3 text-right tabular-nums">{category.units}</td>
                  <td className="px-5 py-3 text-right tabular-nums">
                    {formatUsd(category.revenueCents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="border-t border-zinc-800 pt-5 text-xs text-zinc-500">
        Free-tier demo · first load may need a cold start. SQLite is seeded when
        empty; the import replaces the current dataset atomically.
      </footer>
    </main>
  );
}

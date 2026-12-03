import { formatUsd } from "@/lib/format";
import type { CategoryTotal } from "@/lib/sales";

export function RevenueChart({ categories }: { categories: CategoryTotal[] }) {
  const max = Math.max(...categories.map((category) => category.revenueCents), 1);

  return (
    <section
      role="img"
      aria-label="Revenue by category"
      className="rounded-2xl border border-emerald-500/20 bg-zinc-900/60 p-5 sm:p-6"
    >
      <div className="mb-5 flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-bold text-zinc-100">Revenue by category</h2>
        <span className="text-xs text-zinc-500">one aggregation · no cache</span>
      </div>

      {categories.length === 0 ? (
        <p className="text-sm text-zinc-500">No data. Import a CSV to fill the cauldron.</p>
      ) : (
        <ul className="space-y-4">
          {categories.map((category) => {
            const width = Math.max(2, Math.round((category.revenueCents / max) * 100));
            return (
              <li key={category.category}>
                <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-semibold text-emerald-100">{category.category}</span>
                  <span className="tabular-nums text-zinc-300">{formatUsd(category.revenueCents)}</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-lime-300"
                    style={{ width: `${width}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

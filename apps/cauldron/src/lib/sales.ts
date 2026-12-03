import { getDb } from "./db";
import type { ImportRow } from "./csv-import";

export interface CategoryTotal {
  category: string;
  orders: number;
  units: number;
  revenueCents: number;
}

export interface DashboardSummary {
  source: string;
  updatedAt: string | null;
  orders: number;
  units: number;
  revenueCents: number;
  categories: CategoryTotal[];
}

interface CategoryRow {
  category: string;
  orders: number;
  units: number;
  revenue_cents: number;
}

interface TotalsRow {
  orders: number;
  units: number;
  revenue_cents: number;
}

interface MetaRow {
  value: string;
}

export function replaceSales(rows: ImportRow[]): DashboardSummary {
  const db = getDb();
  const insert = db.prepare(
    `INSERT INTO sales (occurred_on, category, product, units, revenue_cents, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );

  const replace = db.transaction(() => {
    db.prepare("DELETE FROM sales").run();
    const now = new Date().toISOString();
    for (const row of rows) {
      insert.run(row.occurredOn, row.category, row.product, row.units, row.revenueCents, now);
    }
    db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('dataset_source', 'csv')").run();
    db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('dataset_updated_at', ?)").run(now);
  });

  replace();
  return getDashboardSummary();
}

export function getDashboardSummary(): DashboardSummary {
  const db = getDb();

  const categories = db
    .prepare(
      `SELECT category,
              COUNT(*) AS orders,
              COALESCE(SUM(units), 0) AS units,
              COALESCE(SUM(revenue_cents), 0) AS revenue_cents
       FROM sales
       GROUP BY category
       ORDER BY revenue_cents DESC, category ASC`,
    )
    .all() as CategoryRow[];

  const totals = db
    .prepare(
      `SELECT COUNT(*) AS orders,
              COALESCE(SUM(units), 0) AS units,
              COALESCE(SUM(revenue_cents), 0) AS revenue_cents
       FROM sales`,
    )
    .get() as TotalsRow;

  const source = db.prepare("SELECT value FROM meta WHERE key = 'dataset_source'").get() as
    | MetaRow
    | undefined;
  const updatedAt = db.prepare("SELECT value FROM meta WHERE key = 'dataset_updated_at'").get() as
    | MetaRow
    | undefined;

  return {
    source: source?.value ?? "seed",
    updatedAt: updatedAt?.value ?? null,
    orders: totals.orders,
    units: totals.units,
    revenueCents: totals.revenue_cents,
    categories: categories.map((row) => ({
      category: row.category,
      orders: row.orders,
      units: row.units,
      revenueCents: row.revenue_cents,
    })),
  };
}

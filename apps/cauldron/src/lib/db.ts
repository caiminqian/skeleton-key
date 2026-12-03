import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

type SqliteDatabase = Database.Database;

declare global {
  // eslint-disable-next-line no-var
  var __cauldronDb: SqliteDatabase | undefined;
}

type SeedRow = [date: string, category: string, product: string, units: number, cents: number];

const SEED_ROWS: SeedRow[] = [
  ["2026-10-03", "Potions", "Moonlit Elixir", 12, 14_388],
  ["2026-10-04", "Charms", "Pocket Fog", 9, 8_991],
  ["2026-10-05", "Brooms", "Comet 2000", 2, 39_998],
  ["2026-10-06", "Potions", "Garden Gnome Tonic", 18, 9_702],
  ["2026-10-08", "Curses", "Mild Hex Kit", 5, 7_495],
  ["2026-10-09", "Charms", "Lucky Raven Feather", 21, 6_279],
  ["2026-10-10", "Brooms", "Hedgewitch Broom", 4, 31_996],
  ["2026-10-11", "Potions", "Sleepy Hollow Draught", 16, 19_184],
  ["2026-10-12", "Curses", "Papercut Curse", 11, 4_389],
  ["2026-10-13", "Charms", "Pocket Fog", 7, 6_993],
  ["2026-10-15", "Potions", "Moonlit Elixir", 15, 17_985],
  ["2026-10-16", "Brooms", "Comet 2000", 3, 59_997],
  ["2026-10-17", "Curses", "Mild Hex Kit", 8, 11_992],
  ["2026-10-18", "Charms", "Lucky Raven Feather", 19, 5_681],
  ["2026-10-19", "Potions", "Garden Gnome Tonic", 23, 12_397],
  ["2026-10-20", "Brooms", "Hedgewitch Broom", 5, 39_995],
  ["2026-10-21", "Curses", "Papercut Curse", 14, 5_586],
  ["2026-10-22", "Charms", "Pocket Fog", 10, 9_990],
  ["2026-10-23", "Potions", "Sleepy Hollow Draught", 13, 15_587],
  ["2026-10-24", "Curses", "Mild Hex Kit", 6, 8_994],
  ["2026-10-25", "Brooms", "Comet 2000", 2, 39_998],
  ["2026-10-26", "Charms", "Pocket Fog", 12, 11_988],
  ["2026-10-27", "Potions", "Moonlit Elixir", 20, 23_980],
  ["2026-10-28", "Curses", "Papercut Curse", 9, 3_591],
  ["2026-10-29", "Brooms", "Hedgewitch Broom", 3, 23_997],
  ["2026-10-30", "Charms", "Lucky Raven Feather", 24, 7_176],
  ["2026-10-31", "Potions", "Garden Gnome Tonic", 31, 16_709],
  ["2026-11-01", "Curses", "Mild Hex Kit", 7, 10_493],
];

function openDatabase(): SqliteDatabase {
  const file = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "dev.sqlite");
  fs.mkdirSync(path.dirname(file), { recursive: true });

  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      occurred_on TEXT NOT NULL,
      category TEXT NOT NULL,
      product TEXT NOT NULL,
      units INTEGER NOT NULL CHECK (units >= 0),
      revenue_cents INTEGER NOT NULL CHECK (revenue_cents >= 0),
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sales_category ON sales (category);

    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  const row = db.prepare("SELECT COUNT(*) AS count FROM sales").get() as { count: number };
  if (row.count === 0) {
    const insert = db.prepare(
      `INSERT INTO sales (occurred_on, category, product, units, revenue_cents, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );
    const seed = db.transaction(() => {
      const now = new Date().toISOString();
      for (const [date, category, product, units, cents] of SEED_ROWS) {
        insert.run(date, category, product, units, cents, now);
      }
      db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('dataset_source', 'seed')").run();
      db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('dataset_updated_at', ?)").run(now);
    });
    seed();
  }

  return db;
}

export function getDb(): SqliteDatabase {
  globalThis.__cauldronDb ??= openDatabase();
  return globalThis.__cauldronDb;
}

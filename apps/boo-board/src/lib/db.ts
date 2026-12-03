import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

type SqliteDatabase = Database.Database;

declare global {
  // eslint-disable-next-line no-var
  var __booBoardDb: SqliteDatabase | undefined;
}

const SEED_POSTS: Array<{ author: string; body: string; minutesAgo: number }> = [
  { author: "Morticia", body: "The graveyard shift is quiet tonight. Too quiet.", minutesAgo: 2 },
  { author: "Boo", body: "I found a cobweb in the kitchen. It has been there since 1997. Keeping it.", minutesAgo: 9 },
  { author: "Pumpkin", body: "Anyone up for a midnight stroll through the fog?", minutesAgo: 17 },
  { author: "Casper", body: "New here. Do ghosts get a welcome wagon or just a cold spot?", minutesAgo: 31 },
  { author: "Wanda", body: "Reminder: the cauldron needs stirring every 20 minutes. Do not ask how I know.", minutesAgo: 44 },
  { author: "Grim", body: "Lost one scythe. Reward: one mildly haunted lantern.", minutesAgo: 63 },
  { author: "Luna", body: "The moon looks like a scratched coin tonight. Beautiful.", minutesAgo: 91 },
  { author: "Anonymous", body: "First time posting. The void says hello.", minutesAgo: 120 },
];

function openDatabase(): SqliteDatabase {
  const file = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "dev.sqlite");
  fs.mkdirSync(path.dirname(file), { recursive: true });

  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  db.exec(`
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author TEXT NOT NULL,
      body TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden')),
      created_at TEXT NOT NULL,
      client_key TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_posts_visible_created
      ON posts (status, created_at DESC);
  `);

  const row = db.prepare("SELECT COUNT(*) AS count FROM posts").get() as { count: number };
  if (row.count === 0) {
    const insert = db.prepare(
      "INSERT INTO posts (author, body, status, created_at) VALUES (?, ?, 'visible', ?)",
    );
    const seed = db.transaction(() => {
      const now = Date.now();
      for (const post of SEED_POSTS) {
        insert.run(post.author, post.body, new Date(now - post.minutesAgo * 60_000).toISOString());
      }
    });
    seed();
  }

  return db;
}

export function getDb(): SqliteDatabase {
  // Reuse the connection across dev-server hot reloads.
  globalThis.__booBoardDb ??= openDatabase();
  return globalThis.__booBoardDb;
}

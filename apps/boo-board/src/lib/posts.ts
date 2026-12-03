import { getDb } from "./db";
import type { PostInput } from "./validation";

export interface Post {
  id: number;
  author: string;
  body: string;
  createdAt: string;
}

interface PostRow {
  id: number;
  author: string;
  body: string;
  created_at: string;
}

function toPost(row: PostRow): Post {
  return {
    id: row.id,
    author: row.author,
    body: row.body,
    createdAt: row.created_at,
  };
}

export function listVisiblePosts(limit = 50): Post[] {
  const rows = getDb()
    .prepare(
      `SELECT id, author, body, created_at
       FROM posts
       WHERE status = 'visible'
       ORDER BY created_at DESC, id DESC
       LIMIT ?`,
    )
    .all(limit) as PostRow[];

  return rows.map(toPost);
}

export function createPost(input: PostInput, clientKey: string): Post {
  const createdAt = new Date().toISOString();
  const result = getDb()
    .prepare(
      `INSERT INTO posts (author, body, status, created_at, client_key)
       VALUES (?, ?, 'visible', ?, ?)`,
    )
    .run(input.author, input.body, createdAt, clientKey);

  const row = getDb()
    .prepare("SELECT id, author, body, created_at FROM posts WHERE id = ?")
    .get(Number(result.lastInsertRowid)) as PostRow;

  return toPost(row);
}

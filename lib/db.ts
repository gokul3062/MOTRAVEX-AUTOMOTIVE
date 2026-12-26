import { randomBytes } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { attachDatabasePool } from "@vercel/functions";
import { Pool, types } from "pg";

// DATE columns stay as YYYY-MM-DD text; a JavaScript Date would shift them between time zones.
types.setTypeParser(1082, (v) => v);

/** Runs one statement with $1, $2… parameters and returns its rows. */
export type Query = <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>;
type Database = {
  query: Query;
  transaction: <T>(work: (q: Query) => Promise<T>) => Promise<T>;
  /** Runs any files in /migrations that have not run yet, and returns their names. */
  migrate: () => Promise<string[]>;
  close: () => Promise<void>;
};

async function migrate(transaction: Database["transaction"], exec: (q: Query, sql: string) => Promise<unknown>) {
  const folder = path.resolve(/* turbopackIgnore: true */ "migrations");
  return transaction(async (q) => {
    await q("SELECT pg_advisory_xact_lock(1)");
    await q("CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, ran_at TIMESTAMPTZ NOT NULL DEFAULT now())");
    const done = new Set((await q<{ name: string }>("SELECT name FROM schema_migrations")).map((r) => r.name));
    const todo = readdirSync(folder).filter((f) => f.endsWith(".sql") && !done.has(f)).sort();
    for (const name of todo) {
      await exec(q, readFileSync(path.join(folder, name), "utf8"));
      await q("INSERT INTO schema_migrations (name) VALUES ($1)", [name]);
    }
    await q("INSERT INTO meta (key, value) VALUES ('secret', $1) ON CONFLICT DO NOTHING", [randomBytes(32).toString("hex")]);
    return todo;
  });
}

/** Neon in production, or any other Postgres. */
function hosted(connectionString: string): Database {
  // Says outright what pg already does for "require": check the server's certificate.
  connectionString = connectionString.replace(/sslmode=(prefer|require|verify-ca)\b/, "sslmode=verify-full");
  // query_timeout: a connection that died silently (a laptop that slept, a dropped network) fails instead of hanging the page.
  const pool = new Pool({ connectionString, max: 5, idleTimeoutMillis: 5000, connectionTimeoutMillis: 15_000, query_timeout: 15_000, keepAlive: true });
  // An idle connection closed by the server is replaced on the next query; without this it would crash the process.
  pool.on("error", (e) => console.error("Idle database connection closed:", e.message));
  if (process.env.VERCEL) attachDatabasePool(pool);
  const query: Query = async <T>(text: string, params?: unknown[]) => (await pool.query(text, params)).rows as T[];
  const transaction: Database["transaction"] = async (work) => {
    const client = await pool.connect();
    let broken: Error | undefined;
    try {
      await client.query("BEGIN");
      const result = await work(async <T>(text: string, params?: unknown[]) => (await client.query(text, params)).rows as T[]);
      await client.query("COMMIT");
      return result;
    } catch (e) {
      await client.query("ROLLBACK").catch((err: Error) => { broken = err; });
      throw e;
    } finally {
      client.release(broken);
    }
  };
  return { query, transaction, migrate: () => migrate(transaction, (q, sql) => q(sql)), close: () => pool.end() };
}

/** Postgres inside this process, so the project runs on a laptop with no account. */
async function local(): Promise<Database> {
  const { PGlite } = await import("@electric-sql/pglite");
  const where = process.env.LOCAL_DB || path.resolve(/* turbopackIgnore: true */ "data/pg");
  if (!where.startsWith("memory:")) mkdirSync(where, { recursive: true });
  const pg = await PGlite.create(where, { parsers: { 1082: (v: string) => v } });
  const transaction: Database["transaction"] = (work) =>
    pg.transaction((tx) => work(async <T>(text: string, params?: unknown[]) => (await tx.query<T>(text, params)).rows));
  // PGlite runs a file of several statements only through exec, on the connection the transaction holds.
  const run = () => migrate(
    (work) => pg.transaction((tx) => work(Object.assign(
      async <T>(text: string, params?: unknown[]) => (await tx.query<T>(text, params)).rows, { exec: (sql: string) => tx.exec(sql) }))),
    (q, sql) => (q as Query & { exec: (sql: string) => Promise<unknown> }).exec(sql),
  );
  await run();
  return {
    query: async <T>(text: string, params?: unknown[]) => (await pg.query<T>(text, params)).rows,
    transaction,
    migrate: run,
    close: () => pg.close(),
  };
}

const holder = globalThis as unknown as { motravexDb?: Promise<Database> };

export function database(): Promise<Database> {
  if (holder.motravexDb) return holder.motravexDb;
  const url = process.env.DATABASE_URL;
  if (!url && !process.env.LOCAL_DB && process.env.NODE_ENV === "production") throw new Error("DATABASE_URL is not set.");
  const opening = url ? Promise.resolve(hosted(url)) : local();
  holder.motravexDb = opening;
  opening.catch(() => { holder.motravexDb = undefined; });
  return opening;
}

export const query: Query = async (text, params) => (await database()).query(text, params);
/** Inside `work`, use only the query function it is given, or the statement runs outside the transaction. */
export const transaction = async <T>(work: (q: Query) => Promise<T>) => (await database()).transaction(work);

let known: string | undefined;
/** Signs cookies. Made once per database by `migrate`. */
export async function secret() {
  if (known) return known;
  const [row] = await query<{ value: string }>("SELECT value FROM meta WHERE key='secret'");
  if (!row) throw new Error("The database is not set up. Run: npm run db:setup");
  return (known = row.value);
}

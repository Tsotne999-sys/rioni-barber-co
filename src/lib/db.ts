import postgres from "postgres";
import { blocksFor } from "./slots";

// Postgres connection (Neon on Vercel). DATABASE_URL comes from env vars.
// Reuse one client across hot reloads in dev.
const g = globalThis as unknown as { __sql?: postgres.Sql; __schema?: Promise<void> };

function getSql() {
  if (!g.__sql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set. Run `vercel env pull .env.local`.");
    g.__sql = postgres(url, { ssl: "require", max: 5, onnotice: () => {} });
  }
  return g.__sql;
}

/** Creates tables on first use (once per server instance). */
async function db() {
  const sql = getSql();
  g.__schema ??= (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS bookings (
        id          SERIAL PRIMARY KEY,
        barber_id   TEXT NOT NULL,
        service_id  TEXT NOT NULL,
        date        TEXT NOT NULL,
        start_time  TEXT NOT NULL,
        duration    INTEGER NOT NULL,
        name        TEXT NOT NULL,
        phone       TEXT NOT NULL,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
    // One row per 30-minute block a booking occupies.
    // The UNIQUE constraint is what makes double booking impossible,
    // even if two people press "Book" at the exact same moment.
    await sql`
      CREATE TABLE IF NOT EXISTS booked_slots (
        booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
        barber_id  TEXT NOT NULL,
        date       TEXT NOT NULL,
        time       TEXT NOT NULL,
        UNIQUE (barber_id, date, time)
      )`;
    // Login for each barber. Username = barber id (giorgi, luka, nika).
    // Only a hash of the password is stored, never the password itself.
    await sql`
      CREATE TABLE IF NOT EXISTS barber_accounts (
        barber_id     TEXT PRIMARY KEY,
        password_hash TEXT NOT NULL,
        updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;
    // Logged-in sessions. The cookie holds a random token; we store only its hash,
    // so a database leak can't be used to log in.
    await sql`
      CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        user_id    TEXT NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL
      )`;
  })().catch((e) => {
    g.__schema = undefined; // retry next time
    throw e;
  });
  await g.__schema;
  return sql;
}

export type BookingRow = {
  id: number;
  barber_id: string;
  service_id: string;
  date: string;
  start_time: string;
  duration: number;
  name: string;
  phone: string;
  created_at: string;
};

export async function takenBlocks(barberId: string, date: string): Promise<Set<string>> {
  const sql = await db();
  const rows = await sql<{ time: string }[]>`
    SELECT time FROM booked_slots WHERE barber_id = ${barberId} AND date = ${date}`;
  return new Set(rows.map((r) => r.time));
}

export class SlotTakenError extends Error {}

/** Inserts a booking and its blocks in one transaction. Throws SlotTakenError on conflict. */
export async function createBooking(b: Omit<BookingRow, "id" | "created_at">): Promise<number> {
  const sql = await db();
  try {
    // sql.begin = BEGIN ... COMMIT, or ROLLBACK if anything inside throws.
    return await sql.begin(async (tx) => {
      const [{ id }] = await tx<{ id: number }[]>`
        INSERT INTO bookings (barber_id, service_id, date, start_time, duration, name, phone)
        VALUES (${b.barber_id}, ${b.service_id}, ${b.date}, ${b.start_time}, ${b.duration}, ${b.name}, ${b.phone})
        RETURNING id`;
      for (const t of blocksFor(b.start_time, b.duration)) {
        await tx`INSERT INTO booked_slots (booking_id, barber_id, date, time)
                 VALUES (${id}, ${b.barber_id}, ${b.date}, ${t})`;
      }
      return id;
    });
  } catch (e) {
    // 23505 = Postgres "unique_violation"
    if (e instanceof postgres.PostgresError && e.code === "23505") throw new SlotTakenError();
    throw e;
  }
}

/** Upcoming bookings. Pass barberId to get only that barber's bookings. */
export async function listBookings(fromDate: string, barberId?: string): Promise<BookingRow[]> {
  const sql = await db();
  return barberId
    ? sql<BookingRow[]>`
        SELECT * FROM bookings WHERE date >= ${fromDate} AND barber_id = ${barberId}
        ORDER BY date, start_time`
    : sql<BookingRow[]>`
        SELECT * FROM bookings WHERE date >= ${fromDate} ORDER BY date, start_time`;
}

export async function getBooking(id: number): Promise<BookingRow | null> {
  if (!Number.isInteger(id)) return null;
  const sql = await db();
  const [row] = await sql<BookingRow[]>`SELECT * FROM bookings WHERE id = ${id}`;
  return row ?? null;
}

/** Deletes a booking and returns it (or null if it didn't exist). */
export async function deleteBooking(id: number): Promise<BookingRow | null> {
  if (!Number.isInteger(id)) return null;
  const sql = await db();
  const [row] = await sql<BookingRow[]>`DELETE FROM bookings WHERE id = ${id} RETURNING *`;
  return row ?? null;
}

// ---------- Accounts & sessions ----------

export async function getBarberPasswordHash(barberId: string): Promise<string | null> {
  const sql = await db();
  const [row] = await sql<{ password_hash: string }[]>`
    SELECT password_hash FROM barber_accounts WHERE barber_id = ${barberId}`;
  return row?.password_hash ?? null;
}

/** Sets (or resets) a barber's password and logs them out everywhere. */
export async function setBarberPassword(barberId: string, passwordHash: string) {
  const sql = await db();
  await sql.begin(async (tx) => {
    await tx`
      INSERT INTO barber_accounts (barber_id, password_hash) VALUES (${barberId}, ${passwordHash})
      ON CONFLICT (barber_id) DO UPDATE SET password_hash = EXCLUDED.password_hash, updated_at = now()`;
    await tx`DELETE FROM sessions WHERE user_id = ${barberId}`;
  });
}

/** Barber ids that have a password set. */
export async function listAccounts(): Promise<string[]> {
  const sql = await db();
  const rows = await sql<{ barber_id: string }[]>`SELECT barber_id FROM barber_accounts`;
  return rows.map((r) => r.barber_id);
}

export async function insertSession(tokenHash: string, userId: string, expiresAt: Date) {
  const sql = await db();
  await sql`DELETE FROM sessions WHERE expires_at < now()`; // tidy up old sessions
  await sql`INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (${tokenHash}, ${userId}, ${expiresAt})`;
}

export async function findSessionUser(tokenHash: string): Promise<string | null> {
  const sql = await db();
  const [row] = await sql<{ user_id: string }[]>`
    SELECT user_id FROM sessions WHERE token_hash = ${tokenHash} AND expires_at > now()`;
  return row?.user_id ?? null;
}

export async function deleteSession(tokenHash: string) {
  const sql = await db();
  await sql`DELETE FROM sessions WHERE token_hash = ${tokenHash}`;
}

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

export async function listBookings(fromDate: string): Promise<BookingRow[]> {
  const sql = await db();
  return sql<BookingRow[]>`
    SELECT * FROM bookings WHERE date >= ${fromDate} ORDER BY date, start_time`;
}

/** Deletes a booking and returns it (or null if it didn't exist). */
export async function deleteBooking(id: number): Promise<BookingRow | null> {
  if (!Number.isInteger(id)) return null;
  const sql = await db();
  const [row] = await sql<BookingRow[]>`DELETE FROM bookings WHERE id = ${id} RETURNING *`;
  return row ?? null;
}

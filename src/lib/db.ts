import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { blocksFor } from "./slots";

// Node's built-in SQLite: no extra install, data lives in ./data.db.
// Reuse one connection across hot reloads in dev.
const g = globalThis as unknown as { __db?: DatabaseSync };

function open() {
  const db = new DatabaseSync(path.join(process.cwd(), "data.db"), { timeout: 5000 });
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS bookings (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      barber_id   TEXT NOT NULL,
      service_id  TEXT NOT NULL,
      date        TEXT NOT NULL,
      start_time  TEXT NOT NULL,
      duration    INTEGER NOT NULL,
      name        TEXT NOT NULL,
      phone       TEXT NOT NULL,
      created_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );
    -- One row per 30-minute block a booking occupies.
    -- The UNIQUE constraint is what makes double booking impossible,
    -- even if two people press "Book" at the exact same moment.
    CREATE TABLE IF NOT EXISTS booked_slots (
      booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
      barber_id  TEXT NOT NULL,
      date       TEXT NOT NULL,
      time       TEXT NOT NULL,
      UNIQUE (barber_id, date, time)
    );
  `);
  return db;
}

/** Opened lazily on first use, so importing this file has no side effects. */
const getDb = () => (g.__db ??= open());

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

export function takenBlocks(barberId: string, date: string): Set<string> {
  const rows = getDb()
    .prepare("SELECT time FROM booked_slots WHERE barber_id = ? AND date = ?")
    .all(barberId, date) as { time: string }[];
  return new Set(rows.map((r) => r.time));
}

export class SlotTakenError extends Error {}

/** Inserts a booking and its blocks in one transaction. Throws SlotTakenError on conflict. */
export function createBooking(b: Omit<BookingRow, "id" | "created_at">): number {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const res = db
      .prepare(
        `INSERT INTO bookings (barber_id, service_id, date, start_time, duration, name, phone)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(b.barber_id, b.service_id, b.date, b.start_time, b.duration, b.name, b.phone);
    const id = Number(res.lastInsertRowid);
    const insertSlot = db.prepare(
      "INSERT INTO booked_slots (booking_id, barber_id, date, time) VALUES (?, ?, ?, ?)"
    );
    for (const t of blocksFor(b.start_time, b.duration)) insertSlot.run(id, b.barber_id, b.date, t);
    db.exec("COMMIT");
    return id;
  } catch (e) {
    db.exec("ROLLBACK");
    if (e instanceof Error && e.message.includes("UNIQUE")) throw new SlotTakenError();
    throw e;
  }
}

export function listBookings(fromDate: string): BookingRow[] {
  return getDb()
    .prepare("SELECT * FROM bookings WHERE date >= ? ORDER BY date, start_time")
    .all(fromDate) as BookingRow[];
}

export function deleteBooking(id: number): boolean {
  return getDb().prepare("DELETE FROM bookings WHERE id = ?").run(id).changes > 0;
}

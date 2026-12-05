// Login for the shop owner and each barber.
//
// - Owner:   username "owner", password = ADMIN_PASSWORD env var. Sees everything,
//            and sets the barbers' passwords.
// - Barbers: username = barber id (giorgi, luka, nika), password set by the owner.
//            Sees and cancels only their own bookings.
//
// After login the browser gets an httpOnly cookie with a random session token.
// JavaScript in the page can't read it, which protects it from XSS.
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { getBarber } from "./data";
import { deleteSession, findSessionUser, getBarberPasswordHash, insertSession } from "./db";

const scrypt = promisify(scryptCb) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;

export type User = { id: string; role: "owner" | "barber" };

const COOKIE = "rb_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days
export const MIN_PASSWORD = 8;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/** Compares two strings in constant time, so attackers can't guess by timing. */
function safeEqual(a: string, b: string) {
  return timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
}

// ---------- Passwords ----------
// scrypt is a deliberately slow hash: cheap for one login, very expensive for
// someone trying millions of guesses. Each password gets its own random salt.

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, saltHex, keyHex] = stored.split("$");
  if (alg !== "scrypt" || !saltHex || !keyHex) return false;
  const key = await scrypt(password, Buffer.from(saltHex, "hex"), 64);
  const expected = Buffer.from(keyHex, "hex");
  return key.length === expected.length && timingSafeEqual(key, expected);
}

const ownerPassword = () =>
  process.env.ADMIN_PASSWORD ?? (process.env.NODE_ENV === "production" ? undefined : "admin123");

const toUser = (id: string): User | null =>
  id === "owner" ? { id, role: "owner" } : getBarber(id) ? { id, role: "barber" } : null;

export async function checkCredentials(username: string, password: string): Promise<User | null> {
  if (username === "owner") {
    const expected = ownerPassword();
    return expected && safeEqual(password, expected) ? toUser("owner") : null;
  }
  if (!getBarber(username)) return null;
  const hash = await getBarberPasswordHash(username);
  return hash && (await verifyPassword(password, hash)) ? toUser(username) : null;
}

// ---------- Sessions ----------

export async function startSession(user: User) {
  const token = randomBytes(32).toString("base64url");
  await insertSession(sha256(token), user.id, new Date(Date.now() + MAX_AGE * 1000));
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, // not readable from JavaScript
    secure: process.env.NODE_ENV === "production", // HTTPS only
    sameSite: "lax", // not sent on cross-site POSTs (CSRF protection)
    path: "/",
    maxAge: MAX_AGE,
  });
}

/** The logged-in user for this request, or null. */
export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const userId = await findSessionUser(sha256(token));
  return userId ? toUser(userId) : null;
}

export async function endSession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await deleteSession(sha256(token));
  store.delete(COOKIE);
}

/** Can this user see or cancel this barber's bookings? */
export const canManage = (user: User, barberId: string) => user.role === "owner" || user.id === barberId;

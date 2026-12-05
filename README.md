# Rioni Barber Co. — Barbershop website with online booking

[![CI](https://github.com/Tsotne999-sys/rioni-barber-co/actions/workflows/ci.yml/badge.svg)](https://github.com/Tsotne999-sys/rioni-barber-co/actions/workflows/ci.yml)

**Live:** https://rioni-barber-co.vercel.app

A full-stack barbershop website for a (fictional) shop in Kutaisi, Georgia.
Customers pick a service, a barber and a free time slot; staff manage bookings in an admin panel.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · PostgreSQL (Neon) · deployed on Vercel

## Features
- Landing page: services and prices, team, opening hours, contact
- 4-step booking flow: service → barber → day and time → details
- Live availability: only free start times are shown, respecting service length, opening hours, closed days and the current time (Asia/Tbilisi)
- **No double booking.** Each booking reserves its 30-minute blocks in a `booked_slots` table with `UNIQUE(barber_id, date, time)`, inside a transaction, so two simultaneous requests cannot both win
- Server-side validation of every request (the client is never trusted)
- Time off: barbers (or the owner) block whole days or hours; those times disappear for clients, and existing bookings in that period are flagged
- Staff login (`/ka/admin`) with roles:
  - **Owner** sees every booking and sets each barber's password
  - **Barbers** log in with their own name and see and cancel only their own bookings
  - Passwords hashed with scrypt + salt; sessions are random tokens in an httpOnly cookie, stored hashed in the database
- Email (Resend), WhatsApp and Telegram notifications: each barber gets a message on new and cancelled bookings (`src/lib/notify.ts`), sent with `after()` so customers never wait
- Georgian and English (`/ka`, `/en`), Georgian by default, with a language switch on every page

## Run locally
Requires Node.js 20+ and a Postgres database (tables are created automatically on first request).

```bash
npm install
cp .env.example .env.local   # set DATABASE_URL and ADMIN_PASSWORD
npm run dev
```
Or, if the project is linked to Vercel: `vercel env pull .env.local`.

Open http://localhost:3000. Admin: http://localhost:3000/ka/admin.

## Tests
```bash
npm test          # unit tests (Vitest)
npm run lint
npm run typecheck
```
Tests cover the slot logic (overlaps, closing time, Sundays, past times, Tbilisi time zone, time off),
password hashing, and shop data consistency. GitHub Actions runs lint, type check, tests and a
production build on every push.

## API
| Method | Route | Description |
|---|---|---|
| GET | `/api/availability?barber=&service=&date=` | Free start times |
| POST | `/api/bookings` | Create a booking (409 if the slot is taken) |
| POST | `/api/auth/login` | Log in (`owner` or a barber id) and get a session cookie |
| POST | `/api/auth/logout` | Log out |
| GET | `/api/auth/me` | Who is logged in |
| GET | `/api/admin/bookings` | Upcoming bookings (owner: all, barber: own) |
| DELETE | `/api/admin/bookings/:id` | Cancel a booking (owner: any, barber: own) |
| GET/POST | `/api/admin/time-off` | List / add time off (barber: own only); returns clashing bookings |
| DELETE | `/api/admin/time-off/:id` | Remove time off |
| GET/POST | `/api/admin/staff` | Owner only: list barbers / set a barber's password |

## Project structure
```
src/lib/data.ts     shop info, services, barbers (in both languages)
src/lib/i18n.ts     UI text dictionary (ka / en)
src/proxy.ts        redirects / to /ka
src/lib/slots.ts    time-slot logic (pure functions, tested in slots.test.ts)
src/lib/db.ts       Postgres schema and queries
src/lib/auth.ts     password hashing, sessions, roles
src/app/api/...     route handlers
src/components/     BookingWizard, AdminPanel
```

## Ideas for next steps
- SMS or email confirmation for customers (Twilio, Resend)

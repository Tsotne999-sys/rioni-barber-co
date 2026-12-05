# Rioni Barber Co. — Barbershop website with online booking

A full-stack barbershop website for a (fictional) shop in Kutaisi, Georgia.
Customers pick a service, a barber and a free time slot; staff manage bookings in an admin panel.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · SQLite (Node's built-in `node:sqlite`)

## Features
- Landing page: services and prices, team, opening hours, contact
- 4-step booking flow: service → barber → day and time → details
- Live availability: only free start times are shown, respecting service length, opening hours, closed days and the current time (Asia/Tbilisi)
- **No double booking.** Each booking reserves its 30-minute blocks in a `booked_slots` table with `UNIQUE(barber_id, date, time)`, inside a transaction, so two simultaneous requests cannot both win
- Server-side validation of every request (the client is never trusted)
- Admin panel (`/admin`): upcoming bookings, filter by barber, cancel

## Run locally
Requires Node.js 22.13+ (for `node:sqlite`).

```bash
npm install
cp .env.example .env.local   # set ADMIN_PASSWORD
npm run dev
```
Open http://localhost:3000. Admin: http://localhost:3000/admin (default password `admin123`).

## API
| Method | Route | Description |
|---|---|---|
| GET | `/api/availability?barber=&service=&date=` | Free start times |
| POST | `/api/bookings` | Create a booking (409 if the slot is taken) |
| GET | `/api/admin/bookings` | Upcoming bookings (`x-admin-password` header) |
| DELETE | `/api/admin/bookings/:id` | Cancel a booking |

## Project structure
```
src/lib/data.ts     shop info, services, barbers
src/lib/slots.ts    time-slot logic (pure functions)
src/lib/db.ts       SQLite schema and queries
src/app/api/...     route handlers
src/components/     BookingWizard, AdminPanel
```

## Ideas for next steps
- SMS or email confirmation (Twilio, Resend)
- Proper auth for staff (Auth.js)
- Postgres (Supabase or Neon) and deploying to Vercel
- Georgian language version

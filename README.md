# Mountain Rangers Admin

Internal operations platform for Mountain Rangers — manage trips, bookings, passengers, seats, payments, and basic reports.

This is the **MVP Phase 1** scaffold:

- Trips (create, edit, list, detail with seat map)
- Bookings (multi-passenger, breakfast option, paid / partial / unpaid tracking)
- Passenger / customer database (auto-built from bookings, deduped by phone)
- Seat assignment with conflict detection
- Payment recording with full payment history
- Dashboard with key operational numbers
- Per-trip reports: passenger manifest, breakfast count, unpaid bookings, printable manifest
- WhatsApp deep-link from each booking

## Stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS
- Prisma ORM + PostgreSQL
- NextAuth.js (credentials provider, single admin)
- bcryptjs for password hashing

## Getting started

### 1. Prerequisites

- Node.js 20+
- A running PostgreSQL database (local or hosted)

### 2. Install

```bash
npm install
```

### 3. Configure environment

Copy `.env.example` to `.env` and fill in values:

```bash
cp .env.example .env
```

At minimum set:

- `DATABASE_URL` — PostgreSQL connection string
- `NEXTAUTH_SECRET` — generate with `openssl rand -base64 32`
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` — used to create the first admin user

### 4. Migrate the database

```bash
npm run prisma:migrate -- --name init
```

For a hosted/production DB use:

```bash
npm run prisma:deploy
```

### 5. Seed the admin user

```bash
npm run seed
```

### 6. Run the dev server

```bash
npm run dev
```

Open http://localhost:3000 and sign in with the admin credentials.

## Project layout

```
prisma/
  schema.prisma          # Database schema
  seed.ts                # Creates the initial admin user

src/
  app/
    (app)/               # Authenticated app shell (sidebar + main)
      dashboard/
      trips/
      bookings/
      passengers/
      reports/
    api/auth/[...nextauth]/route.ts
    login/               # Sign-in page
    layout.tsx
    page.tsx             # Redirects to /dashboard
  components/            # Shared UI + feature components
  lib/                   # db client, auth options, formatters
  middleware.ts          # Protects all routes except /login + /api/auth
```

## Money handling

All amounts are stored as integers in **minor units** (e.g. cents). Use the helpers in `src/lib/format.ts`:

- `formatMoney(amountMinor)` — display
- `parseMoneyInput(string)` — parse a user-entered amount

The default currency is USD; change it in `formatMoney`.

## Seat assignment

Seat numbers are unique per trip. The DB enforces `@@unique([tripId, seatNumber])` on the Passenger table, and `assignSeat` checks for conflicts before saving.

## What's not in this phase

The following are intentionally deferred to Phase 2/3:

- Expense tracking and profit calculation
- Cashbox / daily cash reconciliation
- Multi-role permissions (Operations / Finance / Guide)
- WhatsApp automation (only deep-link is included)
- CSV / Excel export
- Loyalty program

## Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Build for production |
| `npm run start` | Start the production server |
| `npm run prisma:studio` | Open Prisma Studio |
| `npm run prisma:migrate -- --name <name>` | Create + apply a new migration in dev |
| `npm run prisma:deploy` | Apply existing migrations (prod) |
| `npm run seed` | Create / refresh the admin user |

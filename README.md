# EventFlow

An event booking platform built with Node/TypeScript/Express, Prisma/SQLite, and React/Vite/Tailwind.

## Prerequisites

- Node.js 20+
- npm 10+

## Setup

```bash
npm install
cd server && npx prisma migrate dev --name init
cd server && npm run db:seed
```

## Running

```bash
# From root — starts both server (port 4000) and client (port 5173)
npm run dev
```

## Testing

```bash
npm run test --workspace=server
```

## Architecture

```
server/   Express API + Prisma ORM
client/   React SPA (Vite + Tailwind)
prompts/  Prompt log (graded deliverable)
```

## API Overview

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/register | — | Register |
| POST | /api/auth/login | — | Login |
| GET | /api/events | — | List / search events |
| GET | /api/events/:id | — | Get event |
| POST | /api/events | admin | Create event |
| PATCH | /api/events/:id | admin | Update event |
| DELETE | /api/events/:id | admin | Delete event |
| POST | /api/events/:id/seats | admin | Add seats |
| POST | /api/bookings | user | Create booking |
| GET | /api/bookings/mine | user | My bookings |
| PATCH | /api/bookings/:id/cancel | user | Cancel booking |

## Business Rules

- Event codes are unique.
- Booking an event that has already started is rejected (409).
- Total price is saved at the moment of booking.
- Cancelling returns seats to the event; cancelling twice is rejected (409).
- Seat decrement and booking creation happen in a single transaction — no overselling.

# EventFlow

Event booking platform. Browse events, register and log in, book seats, and manage your reservations. Built with a React + Vite + TypeScript client (Tailwind CSS) and a Node + Express + Prisma + SQLite server. Authentication is JWT-based with password hashing (bcrypt) and role-based access (user / admin).

Event photos courtesy of Unsplash contributors (unsplash.com).

## Prerequisites

- Node.js 20+
- npm 10+

## Running locally

1. Install dependencies (root workspaces):
   ```
   npm install
   ```

2. Create `server/.env` from the example (never commit real values):
   ```
   cp server/.env.example server/.env
   ```
   Then edit `server/.env` and set:
   - `DATABASE_URL="file:./prisma/dev.db"` (or another SQLite file path)
   - `JWT_SECRET="your-secret-here"` (replace with a strong random string)

3. Set up the database (creates tables and applies migrations):
   ```
   cd server && npx prisma migrate dev --name init
   ```

4. Seed demo data (creates the admin and user accounts plus sample events):
   ```
   cd server && npm run db:seed
   ```

5. Start the server (port 4000), in one terminal:
   ```
   cd server && npm run dev
   ```

6. Start the client (port 5173), in another terminal:
   ```
   cd client && npm run dev
   ```
   The client proxies `/api` to `http://localhost:4000`.

| Service | Port |
|---------|------|
| Server (Express) | 4000 |
| Client (Vite dev server) | 5173 |

## Seeded accounts

Created by `server/prisma/seed.ts` (idempotent, safe to re-run):

| Role | Email | Password |
|------|-------|----------|
| admin | admin@eventflow.dev | admin1234 |
| user | user@eventflow.dev | user1234 |

Credentials are dev-only. Change them in production.


## API

Base path: `/api`. All bodies and responses are JSON. Error shape: `{ error: { message: string } }`.

| Method | Path | Auth | Returns / error codes |
|--------|------|------|-----------------------|
| GET | `/health` | — | `{ status: "ok" }` |
| POST | `/auth/register` | — | 201 user (password omitted); 409 if email already registered |
| POST | `/auth/login` | — | 200 `{ token }` (JWT, 7d expiry); 401 invalid credentials |
| GET | `/events` | — | event list; supports `q`, `venue`, `category`, `from`/`dateFrom`, `to`/`dateTo`, `priceMin`, `priceMax` filters |
| GET | `/events/search` | — | same as list |
| GET | `/events/:id` | — | single event; 404 if not found |
| POST | `/events` | admin | 201 created event; 409 if event code already taken |
| PATCH | `/events/:id` | admin | 200 updated event; 404 if not found |
| PUT | `/events/:id` | admin | 200 updated event; 404 if not found |
| DELETE | `/events/:id` | admin | 204; 404 if not found |
| POST | `/events/:id/book` | user | 201 booking; 400 invalid tickets; 404 event not found; 409 event already started; 400 not enough seats |
| POST | `/events/:id/seats` | admin | 200 event with seats added; 400 invalid amount; 404 not found |
| POST | `/events/:id/add-seats` | admin | alias of `/seats` |
| POST | `/events/:eventId/bookings` | user | 201 booking; 404/409 as above |
| GET | `/bookings/mine` | user | current user's bookings (with event) |
| GET | `/bookings/me` | user | alias of `/mine` |
| POST | `/bookings/:id/cancel` | user | 200 cancelled booking; 404 not found; 403 not your booking; 409 already cancelled / event started |
| DELETE | `/bookings/:id` | user | alias of `/cancel` |

Auth is sent as `Authorization: Bearer <token>`. Admin routes additionally require `role === "admin"`.

Business rules verified in code:
- Event codes are unique.
- Booking an event that has already started is rejected (409).
- Seat decrement and booking creation run in a single transaction (no overselling).
- Cancelling returns seats to the event and cannot be done twice (409).
- Total price is saved at booking time.

## Tests

Server tests use Vitest + Supertest against a temporary SQLite database:

```
npm run test --workspace=server
```

Last full run: **71 tests passed across 15 test files**, 0 failures.


## Project structure

```
incubyte-booking/
├── README.md
├── package.json                 # workspaces: server, client
├── .gitignore
├── docs/
│   └── screenshots/
│       └── .gitkeep             # add events-list.png, event-detail.png,
│                                # booking-confirmed.png, my-bookings.png, login.png
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env                     # create from .env.example (not committed)
│   ├── .env.example
│   ├── prisma/
│   │   ├── schema.prisma        # User, Event, Booking models
│   │   ├── seed.ts              # demo admin/user + 8 sample events
│   │   └── migrations/
│   │       └── init/
│   │           └── migration.sql
│   ├── src/
│   │   ├── index.ts
│   │   ├── app.ts
│   │   ├── lib/prisma.ts
│   │   ├── middleware/auth.ts   # requireAuth, requireAdmin
│   │   └── routes/
│   │       ├── auth.ts          # register, login
│   │       ├── bookings.ts      # create booking for an event
│   │       ├── events.ts        # list/get/create/update/delete/book/add-seats
│   │       └── my-bookings.ts   # list my bookings, cancel
│   └── tests/
│       ├── globalSetup.ts
│       ├── setup.ts
│       ├── auth.test.ts
│       ├── bookings.test.ts
│       ├── bookings-auth.test.ts
│       ├── events.test.ts
│       ├── my-bookings.test.ts
│       ├── add-seats.test.ts
│       ├── admin-events.test.ts
│       ├── book-event.test.ts
│       ├── cancel-booking.test.ts
│       ├── post-cancel.test.ts
│       ├── put-event.test.ts
│       ├── search-events.test.ts
│       ├── seats.test.ts
│       ├── list-events.test.ts
│       └── health.test.ts
└── client/
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts           # /api proxy → http://localhost:4000
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── index.html
    ├── public/
    └── src/
        ├── main.tsx
        ├── index.css
        ├── strings.ts           # all user-facing strings
        ├── lib/api.ts           # fetch wrapper with Bearer token
        ├── lib/auth.ts          # token/user localStorage helpers
        ├── components/
        │   ├── TopBar.tsx
        │   ├── ProtectedRoute.tsx
        │   ├── AdminRoute.tsx
        │   ├── ErrorBoundary.tsx
        │   ├── CategoryIcon.tsx
        │   ├── Footer.tsx
        │   ├── PageHeader.tsx
        │   └── SkeletonRows.tsx
        └── pages/
            ├── RegisterPage.tsx
            ├── LoginPage.tsx
            ├── EventsPage.tsx
            ├── EventDetailPage.tsx
            ├── MyBookingsPage.tsx
            └── AdminEventsPage.tsx
```

## Screenshots

![Events list](docs/screenshots/events-list.png)

![Event detail](docs/screenshots/event-detail.png)

![Booking confirmed](docs/screenshots/booking-confirmed.png)

![My bookings](docs/screenshots/my-bookings.png)

![Login](docs/screenshots/login.png)

## My AI usage

- **Amazon Q Developer** — used for the backend: scaffolded the Express app, Prisma schema, auth routes (register/login), JWT middleware, role guard, events and bookings routes, transactional booking logic, and the server test suite. I reviewed and rewrote parts of the generated code myself (e.g., error handling and response shaping).
- **Cline** and **Kilo Code** — used for the frontend and design: built the React/Vite client, pages (register, login, events, event detail, my bookings, admin), components, Tailwind styling, API client, and auth state handling. I reviewed and fixed the generated code myself (notably the register error handling, which was masking real errors behind a generic message).

## Notes

- Raw AI session transcripts are in `prompts/`.
- Event photos courtesy of Unsplash (unsplash.com).



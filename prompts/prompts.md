# Prompt Log

## Brief

Stack: Node with TypeScript and Express, Prisma with SQLite, React with Vite and Tailwind, Vitest and Supertest.

### UI Standards
- Professional and restrained. Muted neutral palette, greys and one accent colour. Generous whitespace.
- No gradients, no neon, no glassmorphism, no emoji in the interface, no huge rounded cards, no drop shadows on everything.
- One clean sans-serif with a clear type scale. Use thin borders and spacing for structure, not shadows.
- Real hierarchy on every page: header with the product name and nav, page title, primary action, then the data in a table or list.
- Design every state: loading, empty, error, success. Buttons need disabled and busy states.
- Accessible: labels on inputs, visible focus rings, AA contrast, fully keyboard reachable.
- Responsive from 360px up.
- Keep every user-facing string in one strings file.

### Backend Standards
- Booking must be correct under concurrency. Decrement seats and create the booking inside a single transaction, and reject the request if seats run out. Never oversell.
- Validate every input at the boundary and return proper status codes: 400, 401, 403, 404, 409.
- Hash passwords, verify tokens in middleware, guard admin routes by role.
- No mocked or fake data in the running app. Seed only a handful of realistic events for the demo.
- No load balancer, no microservices, no queues. One Express app and one SQLite file.

### Business Rules
- Event codes are unique.
- No booking an event that has already started.
- Total price saved at the moment of booking.
- Cancelling returns the seats and cannot happen twice.

---

## Step 1 Prompt

> Yes, that covers the brief now. Two small additions before you say go.
> 1. Name the client pages explicitly: register, login, events list with search and filters, the booking flow, my bookings with cancel, and the admin event screens.
> 2. Add a seed script with a handful of realistic events, so the app has data and your screenshots look like a real product.
> Then tell it yes and let it build step 1. Run the commands yourself and check the test passes before you commit.

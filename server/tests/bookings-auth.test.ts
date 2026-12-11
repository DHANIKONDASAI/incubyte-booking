import request from "supertest";
import { describe, it, expect, beforeEach } from "vitest";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret-change-in-production";

async function seedUser(role = "user") {
  const hashed = await bcrypt.hash("pass", 10);
  const user = await prisma.user.create({
    data: { email: `${role}-${Date.now()}@example.com`, password: hashed, name: role },
  });
  const token = jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET);
  return { user, token };
}

async function seedEvent(overrides: object = {}) {
  return prisma.event.create({
    data: {
      code: `BK-${Date.now()}`,
      name: "Bookable Event",
      description: "desc",
      venue: "Venue",
      category: "music",
      startsAt: new Date(Date.now() + 86_400_000),
      endsAt: new Date(Date.now() + 2 * 86_400_000),
      price: 50,
      totalSeats: 2,
      seatsLeft: 2,
      ...overrides,
    },
  });
}

describe("POST /api/events/:eventId/bookings (authenticated)", () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  it("returns 401 with no token", async () => {
    const event = await seedEvent();
    const res = await request(app).post(`/api/events/${event.id}/bookings`).send({});
    expect(res.status).toBe(401);
  });

  it("returns 404 for a missing event", async () => {
    const { token } = await seedUser();
    const res = await request(app)
      .post("/api/events/99999/bookings")
      .set("Authorization", `Bearer ${token}`)
      .send({});
    expect(res.status).toBe(404);
  });

  it("returns 409 when no seats are left", async () => {
    const { token } = await seedUser();
    const event = await seedEvent({ totalSeats: 1, seatsLeft: 0 });
    const res = await request(app)
      .post(`/api/events/${event.id}/bookings`)
      .set("Authorization", `Bearer ${token}`)
      .send({});
    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/no seats available/i);
  });

  it("returns 409 when the event has already started", async () => {
    const { token } = await seedUser();
    const event = await seedEvent({
      startsAt: new Date(Date.now() - 3_600_000),
      endsAt: new Date(Date.now() + 3_600_000),
    });
    const res = await request(app)
      .post(`/api/events/${event.id}/bookings`)
      .set("Authorization", `Bearer ${token}`)
      .send({});
    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/already started/i);
  });

  it("creates a booking, decrements seatsLeft, saves price at booking time", async () => {
    const { user, token } = await seedUser();
    const event = await seedEvent({ price: 75, totalSeats: 2, seatsLeft: 2 });

    const res = await request(app)
      .post(`/api/events/${event.id}/bookings`)
      .set("Authorization", `Bearer ${token}`)
      .send({});

    expect(res.status).toBe(201);
    expect(res.body.userId).toBe(user.id);
    expect(res.body.eventId).toBe(event.id);
    expect(res.body.totalPrice).toBe(75);
    expect(res.body.status).toBe("confirmed");

    const updated = await prisma.event.findUnique({ where: { id: event.id } });
    expect(updated!.seatsLeft).toBe(1);
  });
});

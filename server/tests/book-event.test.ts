import request from "supertest";
import { describe, it, expect, beforeEach } from "vitest";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret-change-in-production";

async function seedUser() {
  const hashed = await bcrypt.hash("pass", 10);
  const user = await prisma.user.create({
    data: { email: `u${Date.now()}@test.com`, password: hashed, name: "User" },
  });
  return { user, token: jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET) };
}

async function seedEvent(overrides: object = {}) {
  return prisma.event.create({
    data: {
      code: `BK-${Date.now()}`,
      name: "Book Event",
      description: "d",
      venue: "V",
      category: "music",
      startsAt: new Date(Date.now() + 86_400_000),
      endsAt: new Date(Date.now() + 2 * 86_400_000),
      price: 25,
      totalSeats: 10,
      seatsLeft: 10,
      ...overrides,
    },
  });
}

describe("POST /api/events/:id/book", () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  it("returns 401 with no token", async () => {
    const event = await seedEvent();
    const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
    expect(res.status).toBe(401);
  });

  it("returns 404 when event does not exist", async () => {
    const { token } = await seedUser();
    const res = await request(app)
      .post("/api/events/99999/book")
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 1 });
    expect(res.status).toBe(404);
  });

  it("returns 400 when tickets is 0", async () => {
    const { token } = await seedUser();
    const event = await seedEvent();
    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 0 });
    expect(res.status).toBe(400);
  });

  it("returns 400 when tickets is not an integer", async () => {
    const { token } = await seedUser();
    const event = await seedEvent();
    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 1.5 });
    expect(res.status).toBe(400);
  });

  it("returns 400 when tickets exceeds seatsLeft", async () => {
    const { token } = await seedUser();
    const event = await seedEvent({ seatsLeft: 3 });
    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 5 });
    expect(res.status).toBe(400);
    // seatsLeft must not change
    const after = await prisma.event.findUnique({ where: { id: event.id } });
    expect(after!.seatsLeft).toBe(3);
  });

  it("returns 409 when event has already started", async () => {
    const { token } = await seedUser();
    const event = await seedEvent({ startsAt: new Date(Date.now() - 1000) });
    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 1 });
    expect(res.status).toBe(409);
  });

  it("returns 201 with booking and decrements seatsLeft by tickets count", async () => {
    const { token } = await seedUser();
    const event = await seedEvent();
    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ tickets: 3 });
    expect(res.status).toBe(201);
    expect(res.body.seats).toBe(3);
    expect(res.body.totalPrice).toBe(75);
    const after = await prisma.event.findUnique({ where: { id: event.id } });
    expect(after!.seatsLeft).toBe(7);
  });
});

import request from "supertest";
import { describe, it, expect, beforeEach } from "vitest";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret-change-in-production";

async function seedUser(email: string) {
  const hashed = await bcrypt.hash("pass", 10);
  const user = await prisma.user.create({
    data: { email, password: hashed, name: email },
  });
  return { user, token: jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET) };
}

async function seedEvent(overrides: object = {}) {
  return prisma.event.create({
    data: {
      code: `PC-${Date.now()}`,
      name: "Event",
      description: "d",
      venue: "V",
      category: "music",
      startsAt: new Date(Date.now() + 86_400_000),
      endsAt: new Date(Date.now() + 2 * 86_400_000),
      price: 10,
      totalSeats: 5,
      seatsLeft: 4,
      ...overrides,
    },
  });
}

async function seedBooking(userId: number, eventId: number, status = "confirmed") {
  return prisma.booking.create({
    data: { userId, eventId, seats: 1, totalPrice: 10, status },
  });
}

describe("POST /api/bookings/:id/cancel", () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  it("returns 401 with no token", async () => {
    const { user } = await seedUser("a@pc.com");
    const event = await seedEvent();
    const booking = await seedBooking(user.id, event.id);
    const res = await request(app).post(`/api/bookings/${booking.id}/cancel`);
    expect(res.status).toBe(401);
  });

  it("returns 404 when booking does not exist", async () => {
    const { token } = await seedUser("a@pc.com");
    const res = await request(app)
      .post("/api/bookings/99999/cancel")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(404);
  });

  it("returns 403 when booking belongs to someone else", async () => {
    const { user: owner } = await seedUser("owner@pc.com");
    const { token: otherToken } = await seedUser("other@pc.com");
    const event = await seedEvent();
    const booking = await seedBooking(owner.id, event.id);
    const res = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${otherToken}`);
    expect(res.status).toBe(403);
  });

  it("returns 409 when booking is already cancelled", async () => {
    const { user, token } = await seedUser("a@pc.com");
    const event = await seedEvent();
    const booking = await seedBooking(user.id, event.id, "cancelled");
    const res = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/already cancelled/i);
  });

  it("cancels the booking and returns the seat", async () => {
    const { user, token } = await seedUser("a@pc.com");
    const event = await seedEvent();
    const booking = await seedBooking(user.id, event.id);
    const res = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("cancelled");
    const updated = await prisma.event.findUnique({ where: { id: event.id } });
    expect(updated!.seatsLeft).toBe(5);
  });
});

describe("Cancel after event has started (POST and DELETE)", () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  it("POST /cancel returns 409 when event has already started", async () => {
    const { user, token } = await seedUser("b@pc.com");
    const event = await seedEvent({ startsAt: new Date(Date.now() - 1000) });
    const booking = await seedBooking(user.id, event.id);
    const res = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/already started/i);
  });

  it("DELETE /api/bookings/:id returns 409 when event has already started", async () => {
    const { user, token } = await seedUser("c@pc.com");
    const event = await seedEvent({ startsAt: new Date(Date.now() - 1000) });
    const booking = await seedBooking(user.id, event.id);
    const res = await request(app)
      .delete(`/api/bookings/${booking.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/already started/i);
  });
});

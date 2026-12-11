import request from "supertest";
import { describe, it, expect, beforeEach } from "vitest";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret-change-in-production";

async function seedAdmin() {
  const hashed = await bcrypt.hash("pass", 10);
  const admin = await prisma.user.create({
    data: { email: "admin@example.com", password: hashed, name: "Admin", role: "admin" },
  });
  return jwt.sign({ sub: admin.id, role: admin.role }, JWT_SECRET);
}

async function seedEvent() {
  return prisma.event.create({
    data: {
      code: "SEAT-001",
      name: "Seat Test Event",
      description: "desc",
      venue: "Venue",
      category: "music",
      startsAt: new Date(Date.now() + 86_400_000),
      endsAt: new Date(Date.now() + 2 * 86_400_000),
      price: 10,
      totalSeats: 50,
      seatsLeft: 50,
    },
  });
}

describe("POST /api/events/:id/seats", () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  it("returns 401 with no token", async () => {
    const event = await seedEvent();
    const res = await request(app).post(`/api/events/${event.id}/seats`).send({ amount: 10 });
    expect(res.status).toBe(401);
  });

  it("returns 403 for non-admin", async () => {
    const hashed = await bcrypt.hash("pass", 10);
    const user = await prisma.user.create({
      data: { email: "user@example.com", password: hashed, name: "User", role: "user" },
    });
    const userToken = jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET);
    const event = await seedEvent();
    const res = await request(app)
      .post(`/api/events/${event.id}/seats`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ amount: 10 });
    expect(res.status).toBe(403);
  });

  it("returns 404 when event does not exist", async () => {
    const adminToken = await seedAdmin();
    const res = await request(app)
      .post("/api/events/99999/seats")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ amount: 10 });
    expect(res.status).toBe(404);
  });

  it("returns 400 when amount is zero", async () => {
    const adminToken = await seedAdmin();
    const event = await seedEvent();
    const res = await request(app)
      .post(`/api/events/${event.id}/seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ amount: 0 });
    expect(res.status).toBe(400);
  });

  it("returns 400 when amount is negative", async () => {
    const adminToken = await seedAdmin();
    const event = await seedEvent();
    const res = await request(app)
      .post(`/api/events/${event.id}/seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ amount: -5 });
    expect(res.status).toBe(400);
  });

  it("returns 400 when amount is not an integer", async () => {
    const adminToken = await seedAdmin();
    const event = await seedEvent();
    const res = await request(app)
      .post(`/api/events/${event.id}/seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ amount: 2.5 });
    expect(res.status).toBe(400);
  });

  it("returns 200 and increments totalSeats and seatsLeft for admin", async () => {
    const adminToken = await seedAdmin();
    const event = await seedEvent();
    const res = await request(app)
      .post(`/api/events/${event.id}/seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ amount: 20 });
    expect(res.status).toBe(200);
    expect(res.body.totalSeats).toBe(70);
    expect(res.body.seatsLeft).toBe(70);
  });
});

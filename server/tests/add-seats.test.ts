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
    data: { email: "admin@addseat.com", password: hashed, name: "Admin", role: "admin" },
  });
  return jwt.sign({ sub: admin.id, role: admin.role }, JWT_SECRET);
}

async function seedUser() {
  const hashed = await bcrypt.hash("pass", 10);
  const user = await prisma.user.create({
    data: { email: "user@addseat.com", password: hashed, name: "User", role: "user" },
  });
  return jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET);
}

async function seedEvent() {
  return prisma.event.create({
    data: {
      code: "AS-001",
      name: "Add Seats Event",
      description: "d",
      venue: "V",
      category: "music",
      startsAt: new Date(Date.now() + 86_400_000),
      endsAt: new Date(Date.now() + 2 * 86_400_000),
      price: 10,
      totalSeats: 50,
      seatsLeft: 50,
    },
  });
}

describe("POST /api/events/:id/add-seats", () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  it("returns 401 with no token", async () => {
    const event = await seedEvent();
    const res = await request(app).post(`/api/events/${event.id}/add-seats`).send({ seats: 10 });
    expect(res.status).toBe(401);
  });

  it("returns 403 for non-admin", async () => {
    const userToken = await seedUser();
    const event = await seedEvent();
    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ seats: 10 });
    expect(res.status).toBe(403);
  });

  it("returns 404 when event does not exist", async () => {
    const adminToken = await seedAdmin();
    const res = await request(app)
      .post("/api/events/99999/add-seats")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 10 });
    expect(res.status).toBe(404);
  });

  it("returns 400 when seats is zero", async () => {
    const adminToken = await seedAdmin();
    const event = await seedEvent();
    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 0 });
    expect(res.status).toBe(400);
  });

  it("returns 400 when seats is not an integer", async () => {
    const adminToken = await seedAdmin();
    const event = await seedEvent();
    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 2.5 });
    expect(res.status).toBe(400);
  });

  it("returns 200 and increments totalSeats and seatsLeft", async () => {
    const adminToken = await seedAdmin();
    const event = await seedEvent();
    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seats: 20 });
    expect(res.status).toBe(200);
    expect(res.body.totalSeats).toBe(70);
    expect(res.body.seatsLeft).toBe(70);
  });
});

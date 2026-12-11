import request from "supertest";
import { describe, it, expect, beforeEach } from "vitest";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret-change-in-production";

async function seedUsers() {
  const hashed = await bcrypt.hash("pass", 10);
  const user = await prisma.user.create({
    data: { email: "user@put.com", password: hashed, name: "User", role: "user" },
  });
  const admin = await prisma.user.create({
    data: { email: "admin@put.com", password: hashed, name: "Admin", role: "admin" },
  });
  return {
    userToken: jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET),
    adminToken: jwt.sign({ sub: admin.id, role: admin.role }, JWT_SECRET),
  };
}

async function seedEvent() {
  return prisma.event.create({
    data: {
      code: "PUT-001",
      name: "Original",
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

describe("PUT /api/events/:id", () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  it("returns 401 with no token", async () => {
    const event = await seedEvent();
    const res = await request(app).put(`/api/events/${event.id}`).send({ name: "Updated" });
    expect(res.status).toBe(401);
  });

  it("returns 403 for non-admin", async () => {
    const { userToken } = await seedUsers();
    const event = await seedEvent();
    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ name: "Updated" });
    expect(res.status).toBe(403);
  });

  it("returns 404 when event does not exist", async () => {
    const { adminToken } = await seedUsers();
    const res = await request(app)
      .put("/api/events/99999")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Updated" });
    expect(res.status).toBe(404);
  });

  it("returns 200 with updated event for admin", async () => {
    const { adminToken } = await seedUsers();
    const event = await seedEvent();
    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "PUT Updated" });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe("PUT Updated");
  });
});

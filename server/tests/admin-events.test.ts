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
    data: { email: "user@example.com", password: hashed, name: "User", role: "user" },
  });
  const admin = await prisma.user.create({
    data: { email: "admin@example.com", password: hashed, name: "Admin", role: "admin" },
  });
  return {
    userToken: jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET),
    adminToken: jwt.sign({ sub: admin.id, role: admin.role }, JWT_SECRET),
  };
}

async function seedEvent() {
  return prisma.event.create({
    data: {
      code: "UPD-001",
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

describe("PATCH /api/events/:id", () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  it("returns 401 with no token", async () => {
    const event = await seedEvent();
    const res = await request(app).patch(`/api/events/${event.id}`).send({ name: "Updated" });
    expect(res.status).toBe(401);
  });

  it("returns 403 for non-admin", async () => {
    const { userToken } = await seedUsers();
    const event = await seedEvent();
    const res = await request(app)
      .patch(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ name: "Updated" });
    expect(res.status).toBe(403);
  });

  it("returns 404 when event does not exist", async () => {
    const { adminToken } = await seedUsers();
    const res = await request(app)
      .patch("/api/events/99999")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Updated" });
    expect(res.status).toBe(404);
  });

  it("returns 200 with updated event for admin", async () => {
    const { adminToken } = await seedUsers();
    const event = await seedEvent();
    const res = await request(app)
      .patch(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Updated Name" });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe("Updated Name");
  });
});

describe("DELETE /api/events/:id", () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  it("returns 401 with no token", async () => {
    const event = await seedEvent();
    const res = await request(app).delete(`/api/events/${event.id}`);
    expect(res.status).toBe(401);
  });

  it("returns 403 for non-admin", async () => {
    const { userToken } = await seedUsers();
    const event = await seedEvent();
    const res = await request(app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${userToken}`);
    expect(res.status).toBe(403);
  });

  it("returns 404 when event does not exist", async () => {
    const { adminToken } = await seedUsers();
    const res = await request(app)
      .delete("/api/events/99999")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(404);
  });

  it("returns 204 and removes the event for admin", async () => {
    const { adminToken } = await seedUsers();
    const event = await seedEvent();
    const res = await request(app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(204);

    const gone = await prisma.event.findUnique({ where: { id: event.id } });
    expect(gone).toBeNull();
  });
});

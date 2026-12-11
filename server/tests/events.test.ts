import request from "supertest";
import { describe, it, expect, beforeEach } from "vitest";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret-change-in-production";

const validEvent = {
  code: "EVT-100",
  name: "Concert",
  description: "A great show",
  venue: "Arena",
  category: "music",
  startsAt: new Date(Date.now() + 86_400_000).toISOString(),
  endsAt: new Date(Date.now() + 2 * 86_400_000).toISOString(),
  price: 50,
  totalSeats: 100,
};

describe("POST /api/events", () => {
  let userToken: string;
  let adminToken: string;

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const hashed = await bcrypt.hash("pass", 10);

    const user = await prisma.user.create({
      data: { email: "user@example.com", password: hashed, name: "User", role: "user" },
    });
    const admin = await prisma.user.create({
      data: { email: "admin@example.com", password: hashed, name: "Admin", role: "admin" },
    });

    userToken = jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET);
    adminToken = jwt.sign({ sub: admin.id, role: admin.role }, JWT_SECRET);
  });

  it("returns 401 with no token, 403 for non-admin, 201 for admin", async () => {
    const noAuth = await request(app).post("/api/events").send(validEvent);
    expect(noAuth.status).toBe(401);

    const asUser = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${userToken}`)
      .send(validEvent);
    expect(asUser.status).toBe(403);

    const asAdmin = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(validEvent);
    expect(asAdmin.status).toBe(201);
    expect(asAdmin.body.code).toBe("EVT-100");

    const duplicate = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(validEvent);
    expect(duplicate.status).toBe(409);
  });
});

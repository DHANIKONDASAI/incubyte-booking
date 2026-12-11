import request from "supertest";
import { describe, it, expect, beforeEach } from "vitest";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret-change-in-production";

describe("POST /api/events/:eventId/bookings", () => {
  let eventId: number;
  let tokenA: string;
  let tokenB: string;

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    const hashed = await bcrypt.hash("pass", 10);
    const userA = await prisma.user.create({
      data: { email: "a@test.com", password: hashed, name: "User A" },
    });
    const userB = await prisma.user.create({
      data: { email: "b@test.com", password: hashed, name: "User B" },
    });
    tokenA = jwt.sign({ sub: userA.id, role: userA.role }, JWT_SECRET);
    tokenB = jwt.sign({ sub: userB.id, role: userB.role }, JWT_SECRET);

    const event = await prisma.event.create({
      data: {
        code: "EVT-001",
        name: "Test Event",
        description: "desc",
        venue: "Venue",
        category: "music",
        startsAt: new Date(Date.now() + 86_400_000),
        endsAt: new Date(Date.now() + 2 * 86_400_000),
        price: 100,
        totalSeats: 1,
        seatsLeft: 1,
      },
    });
    eventId = event.id;
  });

  it("returns 201 for user A and 409 for user B when only 1 seat exists", async () => {
    const resA = await request(app)
      .post(`/api/events/${eventId}/bookings`)
      .set("Authorization", `Bearer ${tokenA}`)
      .send({});

    expect(resA.status).toBe(201);

    const resB = await request(app)
      .post(`/api/events/${eventId}/bookings`)
      .set("Authorization", `Bearer ${tokenB}`)
      .send({});

    expect(resB.status).toBe(409);
    expect(resB.body.error.message).toMatch(/no seats available/i);
  });
});

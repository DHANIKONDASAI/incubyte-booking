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

async function seedEvent(code: string) {
  return prisma.event.create({
    data: {
      code,
      name: "Event",
      description: "d",
      venue: "V",
      category: "music",
      startsAt: new Date(Date.now() + 86_400_000),
      endsAt: new Date(Date.now() + 2 * 86_400_000),
      price: 10,
      totalSeats: 10,
      seatsLeft: 10,
    },
  });
}

describe("GET /api/bookings/me", () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
  });

  it("returns 401 with no token", async () => {
    const res = await request(app).get("/api/bookings/me");
    expect(res.status).toBe(401);
  });

  it("returns only the caller's own bookings", async () => {
    const { user: userA, token: tokenA } = await seedUser("a@example.com");
    const { user: userB, token: tokenB } = await seedUser("b@example.com");
    const event = await seedEvent("ME-001");

    await prisma.booking.createMany({
      data: [
        { userId: userA.id, eventId: event.id, seats: 1, totalPrice: 10 },
        { userId: userA.id, eventId: event.id, seats: 1, totalPrice: 10 },
        { userId: userB.id, eventId: event.id, seats: 1, totalPrice: 10 },
      ],
    });

    const resA = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${tokenA}`);

    expect(resA.status).toBe(200);
    expect(Array.isArray(resA.body)).toBe(true);
    expect(resA.body.length).toBe(2);
    expect(resA.body.every((b: any) => b.userId === userA.id)).toBe(true);

    const resB = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${tokenB}`);

    expect(resB.status).toBe(200);
    expect(resB.body.length).toBe(1);
    expect(resB.body[0].userId).toBe(userB.id);
  });
});

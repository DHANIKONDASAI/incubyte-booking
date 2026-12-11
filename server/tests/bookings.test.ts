import request from "supertest";
import { describe, it, expect, beforeEach } from "vitest";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";

describe("POST /api/events/:eventId/bookings", () => {
  let eventId: number;

  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();

    await prisma.user.createMany({
      data: [
        { id: 1, email: "a@test.com", password: "x", name: "User A" },
        { id: 2, email: "b@test.com", password: "x", name: "User B" },
      ],
    });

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
      .send({ userId: 1 });

    expect(resA.status).toBe(201);

    const resB = await request(app)
      .post(`/api/events/${eventId}/bookings`)
      .send({ userId: 2 });

    expect(resB.status).toBe(409);
    expect(resB.body.error.message).toMatch(/no seats available/i);
  });
});

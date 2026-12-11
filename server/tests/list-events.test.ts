import request from "supertest";
import { describe, it, expect, beforeEach } from "vitest";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";

const future = (days: number) => new Date(Date.now() + days * 86_400_000);

async function seedEvent(overrides: object = {}) {
  return prisma.event.create({
    data: {
      code: `CODE-${Math.random().toString(36).slice(2)}`,
      name: "Default Event",
      description: "desc",
      venue: "Main Stage",
      category: "music",
      startsAt: future(1),
      endsAt: future(2),
      price: 10,
      totalSeats: 50,
      seatsLeft: 50,
      ...overrides,
    },
  });
}

describe("GET /api/events", () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
  });

  it("returns 200 with an array, no auth required", async () => {
    await seedEvent({ name: "Rock Night", venue: "Arena" });
    await seedEvent({ name: "Jazz Evening", venue: "Club" });

    const res = await request(app).get("/api/events");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(2);
  });

  it("filters by q (name, case-insensitive)", async () => {
    await seedEvent({ name: "Rock Night" });
    await seedEvent({ name: "Jazz Evening" });

    const res = await request(app).get("/api/events?q=rock");
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].name).toBe("Rock Night");
  });

  it("filters by q matching venue", async () => {
    await seedEvent({ name: "Show", venue: "Madison Square Garden" });
    await seedEvent({ name: "Other", venue: "Club" });

    const res = await request(app).get("/api/events?q=madison");
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
  });

  it("filters by category", async () => {
    await seedEvent({ category: "music" });
    await seedEvent({ category: "sports" });

    const res = await request(app).get("/api/events?category=sports");
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].category).toBe("sports");
  });

  it("filters by date range (from / to)", async () => {
    await seedEvent({ startsAt: future(5), endsAt: future(6) });
    await seedEvent({ startsAt: future(20), endsAt: future(21) });

    const from = future(3).toISOString();
    const to = future(10).toISOString();

    const res = await request(app).get(`/api/events?from=${from}&to=${to}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
  });
});

describe("GET /api/events/:id", () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
  });

  it("returns 200 with the event for an existing id", async () => {
    const event = await seedEvent({ name: "Solo Show" });

    const res = await request(app).get(`/api/events/${event.id}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(event.id);
    expect(res.body.name).toBe("Solo Show");
  });

  it("returns 404 for a missing id", async () => {
    const res = await request(app).get("/api/events/99999");
    expect(res.status).toBe(404);
  });
});

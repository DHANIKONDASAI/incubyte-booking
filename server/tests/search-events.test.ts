import request from "supertest";
import { describe, it, expect, beforeEach } from "vitest";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";

const future = (days: number) => new Date(Date.now() + days * 86_400_000);

async function seed(overrides: object = {}) {
  return prisma.event.create({
    data: {
      code: `SRCH-${Math.random().toString(36).slice(2)}`,
      name: "Default Event",
      description: "desc",
      venue: "Main Stage",
      category: "music",
      startsAt: future(1),
      endsAt: future(2),
      price: 50,
      totalSeats: 100,
      seatsLeft: 100,
      ...overrides,
    },
  });
}

describe("GET /api/events/search", () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.event.deleteMany();
  });

  it("returns 200 with all events when no filters given", async () => {
    await seed(); await seed();
    const res = await request(app).get("/api/events/search");
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(2);
  });

  it("filters by q matching name (case-insensitive)", async () => {
    await seed({ name: "Rock Night" });
    await seed({ name: "Jazz Evening" });
    const res = await request(app).get("/api/events/search?q=rock");
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].name).toBe("Rock Night");
  });

  it("filters by q matching venue", async () => {
    await seed({ venue: "Madison Square Garden" });
    await seed({ venue: "Club" });
    const res = await request(app).get("/api/events/search?q=madison");
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
  });

  it("filters by category", async () => {
    await seed({ category: "sports" });
    await seed({ category: "music" });
    const res = await request(app).get("/api/events/search?category=sports");
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].category).toBe("sports");
  });

  it("filters by date range (dateFrom / dateTo)", async () => {
    await seed({ startsAt: future(5), endsAt: future(6) });
    await seed({ startsAt: future(20), endsAt: future(21) });
    const dateFrom = future(3).toISOString();
    const dateTo = future(10).toISOString();
    const res = await request(app).get(`/api/events/search?dateFrom=${dateFrom}&dateTo=${dateTo}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
  });

  it("filters by priceMin", async () => {
    await seed({ price: 20 });
    await seed({ price: 80 });
    const res = await request(app).get("/api/events/search?priceMin=50");
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].price).toBe(80);
  });

  it("filters by priceMax", async () => {
    await seed({ price: 20 });
    await seed({ price: 80 });
    const res = await request(app).get("/api/events/search?priceMax=50");
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].price).toBe(20);
  });

  it("filters by venue exact param", async () => {
    await seed({ venue: "The O2" });
    await seed({ venue: "Wembley" });
    const res = await request(app).get("/api/events/search?venue=The+O2");
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].venue).toBe("The O2");
  });
});

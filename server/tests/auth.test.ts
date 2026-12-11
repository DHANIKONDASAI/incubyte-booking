import request from "supertest";
import { describe, it, expect, beforeEach } from "vitest";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";

describe("POST /api/auth/register", () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.user.deleteMany();
  });

  it("returns 201 with user (no password) and 409 on duplicate email", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "alice@example.com", password: "secret123", name: "Alice" });

    expect(res.status).toBe(201);
    expect(res.body.email).toBe("alice@example.com");
    expect(res.body.password).toBeUndefined();

    const res2 = await request(app)
      .post("/api/auth/register")
      .send({ email: "alice@example.com", password: "other", name: "Alice2" });

    expect(res2.status).toBe(409);
    expect(res2.body.error.message).toMatch(/already registered/i);
  });
});

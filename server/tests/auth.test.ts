import request from "supertest";
import { describe, it, expect, beforeEach } from "vitest";
import { app } from "../src/app";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";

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

describe("POST /api/auth/login", () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.user.deleteMany();
    await prisma.user.create({
      data: {
        email: "bob@example.com",
        password: await bcrypt.hash("correct", 10),
        name: "Bob",
      },
    });
  });

  it("returns 200 with a token on correct credentials and 401 on wrong password", async () => {
    const ok = await request(app)
      .post("/api/auth/login")
      .send({ email: "bob@example.com", password: "correct" });

    expect(ok.status).toBe(200);
    expect(typeof ok.body.token).toBe("string");
    expect(ok.body.token.length).toBeGreaterThan(0);

    const bad = await request(app)
      .post("/api/auth/login")
      .send({ email: "bob@example.com", password: "wrong" });

    expect(bad.status).toBe(401);
  });
});

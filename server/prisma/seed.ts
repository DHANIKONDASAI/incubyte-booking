/**
 * Seed script — idempotent (safe to run multiple times).
 *
 * Default credentials (dev only):
 *   admin  admin@eventflow.dev  /  admin1234
 *   user   user@eventflow.dev   /  user1234
 */

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // ── Users ────────────────────────────────────────────────────────────────
  const adminPassword = await bcrypt.hash("admin1234", 10);
  const userPassword = await bcrypt.hash("user1234", 10);

  await prisma.user.upsert({
    where: { email: "admin@eventflow.dev" },
    update: {},
    create: {
      email: "admin@eventflow.dev",
      password: adminPassword,
      name: "Admin User",
      role: "admin",
    },
  });

  await prisma.user.upsert({
    where: { email: "user@eventflow.dev" },
    update: {},
    create: {
      email: "user@eventflow.dev",
      password: userPassword,
      name: "Regular User",
      role: "user",
    },
  });

  // ── Events ───────────────────────────────────────────────────────────────
  const events = [
    {
      code: "ROCK-2025-01",
      name: "Rock the Arena",
      description: "A night of classic rock anthems with live bands from across the country.",
      venue: "Madison Square Garden, New York",
      category: "music",
      startsAt: new Date("2025-09-12T20:00:00Z"),
      endsAt: new Date("2025-09-12T23:30:00Z"),
      price: 85,
      totalSeats: 500,
    },
    {
      code: "JAZZ-2025-01",
      name: "Jazz Under the Stars",
      description: "An intimate outdoor jazz evening featuring local and international artists.",
      venue: "Millennium Park, Chicago",
      category: "music",
      startsAt: new Date("2025-08-22T19:00:00Z"),
      endsAt: new Date("2025-08-22T22:00:00Z"),
      price: 45,
      totalSeats: 200,
    },
    {
      code: "TECH-2025-01",
      name: "DevConf 2025",
      description: "Two-day conference covering cloud, AI, and open-source engineering.",
      venue: "Moscone Center, San Francisco",
      category: "conference",
      startsAt: new Date("2025-10-05T09:00:00Z"),
      endsAt: new Date("2025-10-06T18:00:00Z"),
      price: 299,
      totalSeats: 1200,
    },
    {
      code: "SPORT-2025-01",
      name: "City Marathon 2025",
      description: "Annual 42 km city marathon open to amateur and professional runners.",
      venue: "Central Park, New York",
      category: "sports",
      startsAt: new Date("2025-11-02T07:00:00Z"),
      endsAt: new Date("2025-11-02T14:00:00Z"),
      price: 60,
      totalSeats: 3000,
    },
    {
      code: "COMEDY-2025-01",
      name: "Laugh Factory Live",
      description: "Stand-up comedy showcase with five headline comedians.",
      venue: "The Comedy Store, Los Angeles",
      category: "comedy",
      startsAt: new Date("2025-07-18T21:00:00Z"),
      endsAt: new Date("2025-07-18T23:00:00Z"),
      price: 35,
      totalSeats: 150,
    },
    {
      code: "THEATRE-2025-01",
      name: "Hamlet — Modern Retelling",
      description: "A bold contemporary adaptation of Shakespeare's Hamlet set in a tech startup.",
      venue: "Royal Exchange Theatre, Manchester",
      category: "theatre",
      startsAt: new Date("2025-09-27T19:30:00Z"),
      endsAt: new Date("2025-09-27T22:00:00Z"),
      price: 55,
      totalSeats: 300,
    },
    {
      code: "FOOD-2025-01",
      name: "Street Food Festival",
      description: "Over 80 vendors serving cuisines from 30 countries across two days.",
      venue: "Battersea Power Station, London",
      category: "food",
      startsAt: new Date("2025-08-09T11:00:00Z"),
      endsAt: new Date("2025-08-10T21:00:00Z"),
      price: 15,
      totalSeats: 5000,
    },
    {
      code: "FILM-2025-01",
      name: "Indie Film Showcase",
      description: "Curated screening of award-winning independent films with director Q&As.",
      venue: "BFI Southbank, London",
      category: "film",
      startsAt: new Date("2025-10-18T14:00:00Z"),
      endsAt: new Date("2025-10-18T21:00:00Z"),
      price: 25,
      totalSeats: 180,
    },
  ];

  for (const event of events) {
    await prisma.event.upsert({
      where: { code: event.code },
      update: {},
      create: { ...event, seatsLeft: event.totalSeats },
    });
  }

  // ── Summary ──────────────────────────────────────────────────────────────
  const userCount = await prisma.user.count();
  const eventCount = await prisma.event.count();
  console.log(`✓ Seeded: ${userCount} users, ${eventCount} events`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

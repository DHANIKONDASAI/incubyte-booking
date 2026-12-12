import "dotenv/config";
/**
 * Seed script — idempotent (safe to run multiple times).
 * Dates are computed relative to today so they are always in the future.
 *
 * Default credentials (dev only):
 *   admin  admin@eventflow.dev  /  admin1234
 *   user   user@eventflow.dev   /  user1234
 */

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

/** Return a Date that is `days` days from today at the given local hour (0-23). */
function future(days: number, hour = 19): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d;
}

async function main() {
  // ── Users ────────────────────────────────────────────────────────────────
  const adminPassword = await bcrypt.hash("admin1234", 10);
  const userPassword  = await bcrypt.hash("user1234",  10);

  await prisma.user.upsert({
    where:  { email: "admin@eventflow.dev" },
    update: {},
    create: { email: "admin@eventflow.dev", password: adminPassword, name: "Admin User", role: "admin" },
  });

  await prisma.user.upsert({
    where:  { email: "user@eventflow.dev" },
    update: {},
    create: { email: "user@eventflow.dev", password: userPassword, name: "Regular User", role: "user" },
  });

  // ── Events ───────────────────────────────────────────────────────────────
  const events = [
    {
      code: "ROCK-001",
      name: "Rock the Arena",
      description: "A night of classic rock anthems with live bands from across the country.",
      venue: "Madison Square Garden, New York",
      category: "music",
      startsAt: future(7, 20),
      endsAt:   future(7, 23),
      price: 85,
      totalSeats: 500,
    },
    {
      code: "JAZZ-001",
      name: "Jazz Under the Stars",
      description: "An intimate outdoor jazz evening featuring local and international artists.",
      venue: "Millennium Park, Chicago",
      category: "music",
      startsAt: future(14, 19),
      endsAt:   future(14, 22),
      price: 45,
      totalSeats: 200,
    },
    {
      code: "TECH-001",
      name: "DevConf 2027",
      description: "Two-day conference covering cloud, AI, and open-source engineering.",
      venue: "Moscone Center, San Francisco",
      category: "conference",
      startsAt: future(21, 9),
      endsAt:   future(22, 18),
      price: 299,
      totalSeats: 1200,
    },
    {
      code: "SPORT-001",
      name: "City Marathon",
      description: "Annual 42 km city marathon open to amateur and professional runners.",
      venue: "Central Park, New York",
      category: "sports",
      startsAt: future(30, 7),
      endsAt:   future(30, 14),
      price: 60,
      totalSeats: 3000,
    },
    {
      code: "COMEDY-001",
      name: "Laugh Factory Live",
      description: "Stand-up comedy showcase with five headline comedians.",
      venue: "The Comedy Store, Los Angeles",
      category: "comedy",
      startsAt: future(10, 21),
      endsAt:   future(10, 23),
      price: 35,
      totalSeats: 150,
    },
    {
      code: "THEATRE-001",
      name: "Hamlet — Modern Retelling",
      description: "A bold contemporary adaptation of Shakespeare's Hamlet set in a tech startup.",
      venue: "Royal Exchange Theatre, Manchester",
      category: "theatre",
      startsAt: future(45, 19),
      endsAt:   future(45, 22),
      price: 55,
      totalSeats: 300,
    },
    {
      code: "FOOD-001",
      name: "Street Food Festival",
      description: "Over 80 vendors serving cuisines from 30 countries across two days.",
      venue: "Battersea Power Station, London",
      category: "food",
      startsAt: future(3, 11),
      endsAt:   future(4, 21),
      price: 15,
      totalSeats: 5000,
    },
    {
      code: "FILM-001",
      name: "Indie Film Showcase",
      description: "Curated screening of award-winning independent films with director Q&As.",
      venue: "BFI Southbank, London",
      category: "film",
      startsAt: future(60, 14),
      endsAt:   future(60, 21),
      price: 25,
      totalSeats: 180,
    },
  ];

  for (const event of events) {
    await prisma.event.upsert({
      where:  { code: event.code },
      // Update dates and details on every run so re-seeding always gives fresh future dates
      update: {
        startsAt: event.startsAt,
        endsAt:   event.endsAt,
        name:     event.name,
        venue:    event.venue,
        price:    event.price,
      },
      create: { ...event, seatsLeft: event.totalSeats },
    });
  }

  const userCount  = await prisma.user.count();
  const eventCount = await prisma.event.count();
  console.log(`✓ Seeded: ${userCount} users, ${eventCount} events`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());

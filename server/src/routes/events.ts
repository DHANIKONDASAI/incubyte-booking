import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth, requireAdmin } from "../middleware/auth";

export const eventsRouter = Router();

function buildEventWhere(q: Record<string, string>) {
  const { q: text, venue, category, from, to, dateFrom, dateTo, priceMin, priceMax } = q;
  return {
    ...(text && {
      OR: [
        { name: { contains: text } },
        { venue: { contains: text } },
      ],
    }),
    ...(venue && { venue: { contains: venue } }),
    ...(category && { category }),
    ...((from || to || dateFrom || dateTo) && {
      startsAt: {
        ...(( from || dateFrom) && { gte: new Date((from || dateFrom)!) }),
        ...((to || dateTo) && { lte: new Date((to || dateTo)!) }),
      },
    }),
    ...((priceMin || priceMax) && {
      price: {
        ...(priceMin && { gte: Number(priceMin) }),
        ...(priceMax && { lte: Number(priceMax) }),
      },
    }),
  };
}

eventsRouter.get("/", async (req, res, next) => {
  try {
    const events = await prisma.event.findMany({
      where: buildEventWhere(req.query as Record<string, string>),
      orderBy: { startsAt: "asc" },
    });
    res.json(events);
  } catch (err) {
    next(err);
  }
});

eventsRouter.get("/search", async (req, res, next) => {
  try {
    const events = await prisma.event.findMany({
      where: buildEventWhere(req.query as Record<string, string>),
      orderBy: { startsAt: "asc" },
    });
    res.json(events);
  } catch (err) {
    next(err);
  }
});

eventsRouter.get("/:id", async (req, res, next) => {
  try {
    const event = await prisma.event.findUnique({ where: { id: Number(req.params.id) } });
    if (!event) return res.status(404).json({ error: { message: "Event not found" } });
    res.json(event);
  } catch (err) {
    next(err);
  }
});

eventsRouter.post("/", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const event = await prisma.event.create({
      data: {
        ...req.body,
        startsAt: new Date(req.body.startsAt),
        endsAt: new Date(req.body.endsAt),
        seatsLeft: req.body.totalSeats,
      },
    });
    res.status(201).json(event);
  } catch (err: any) {
    if (err.code === "P2002") {
      return res.status(409).json({ error: { message: "Event code already taken" } });
    }
    next(err);
  }
});

async function updateEvent(req: any, res: any, next: any) {
  try {
    const event = await prisma.event.update({
      where: { id: Number(req.params.id) },
      data: req.body,
    });
    res.json(event);
  } catch (err: any) {
    if (err.code === "P2025") {
      return res.status(404).json({ error: { message: "Event not found" } });
    }
    next(err);
  }
}

eventsRouter.patch("/:id", requireAuth, requireAdmin, updateEvent);
eventsRouter.put("/:id", requireAuth, requireAdmin, updateEvent);

eventsRouter.delete("/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    await prisma.event.delete({ where: { id: Number(req.params.id) } });
    res.status(204).send();
  } catch (err: any) {
    if (err.code === "P2025") {
      return res.status(404).json({ error: { message: "Event not found" } });
    }
    next(err);
  }
});

eventsRouter.post("/:id/book", requireAuth, async (req, res, next) => {
  const eventId = Number(req.params.id);
  const tickets = req.body.tickets;

  if (!Number.isInteger(tickets) || tickets < 1) {
    return res.status(400).json({ error: { message: "tickets must be a positive integer" } });
  }

  try {
    const booking = await prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId } });
      if (!event) throw Object.assign(new Error("Event not found"), { status: 404 });
      if (event.startsAt <= new Date()) throw Object.assign(new Error("Event has already started"), { status: 409 });
      if (tickets > event.seatsLeft) throw Object.assign(new Error("Not enough seats available"), { status: 400 });

      await tx.event.update({ where: { id: eventId }, data: { seatsLeft: { decrement: tickets } } });
      return tx.booking.create({
        data: { userId: req.user!.sub, eventId, seats: tickets, totalPrice: event.price * tickets },
      });
    });
    res.status(201).json(booking);
  } catch (err: any) {
    if (err.status) return res.status(err.status).json({ error: { message: err.message } });
    next(err);
  }
});

async function addSeatsHandler(req: any, res: any, next: any) {
  const amount = req.body.amount ?? req.body.seats;
  if (!Number.isInteger(amount) || amount < 1) {
    return res.status(400).json({ error: { message: "seats must be a positive integer" } });
  }
  try {
    const event = await prisma.event.update({
      where: { id: Number(req.params.id) },
      data: {
        totalSeats: { increment: amount },
        seatsLeft: { increment: amount },
      },
    });
    res.json(event);
  } catch (err: any) {
    if (err.code === "P2025") {
      return res.status(404).json({ error: { message: "Event not found" } });
    }
    next(err);
  }
}

eventsRouter.post("/:id/seats", requireAuth, requireAdmin, addSeatsHandler);
eventsRouter.post("/:id/add-seats", requireAuth, requireAdmin, addSeatsHandler);

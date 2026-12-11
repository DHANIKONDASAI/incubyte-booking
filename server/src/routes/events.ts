import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth, requireAdmin } from "../middleware/auth";

export const eventsRouter = Router();

eventsRouter.get("/", async (req, res, next) => {
  try {
    const { q, category, from, to } = req.query as Record<string, string>;
    const events = await prisma.event.findMany({
      where: {
        ...(q && {
          OR: [
            { name: { contains: q } },
            { venue: { contains: q } },
          ],
        }),
        ...(category && { category }),
        ...(from || to
          ? {
              startsAt: {
                ...(from && { gte: new Date(from) }),
                ...(to && { lte: new Date(to) }),
              },
            }
          : {}),
      },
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

eventsRouter.patch("/:id", requireAuth, requireAdmin, async (req, res, next) => {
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
});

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

eventsRouter.post("/:id/seats", requireAuth, requireAdmin, async (req, res, next) => {
  const amount = req.body.amount;
  if (!Number.isInteger(amount) || amount < 1) {
    return res.status(400).json({ error: { message: "amount must be a positive integer" } });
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
});

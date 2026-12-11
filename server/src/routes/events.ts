import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth, requireAdmin } from "../middleware/auth";

export const eventsRouter = Router();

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

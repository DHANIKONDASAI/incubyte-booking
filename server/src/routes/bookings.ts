import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth } from "../middleware/auth";

export const bookingsRouter = Router({ mergeParams: true });

bookingsRouter.post("/", requireAuth, async (req, res, next) => {
  const eventId = Number(req.params.eventId);
  const userId = req.user!.sub;

  try {
    const booking = await prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId } });

      if (!event) {
        throw Object.assign(new Error("Event not found"), { status: 404 });
      }
      if (event.startsAt <= new Date()) {
        throw Object.assign(new Error("Event has already started"), { status: 409 });
      }
      if (event.seatsLeft < 1) {
        throw Object.assign(new Error("No seats available"), { status: 409 });
      }

      await tx.event.update({
        where: { id: eventId },
        data: { seatsLeft: { decrement: 1 } },
      });

      return tx.booking.create({
        data: { userId, eventId, seats: 1, totalPrice: event.price },
      });
    });

    res.status(201).json(booking);
  } catch (err: any) {
    if (err.status === 404 || err.status === 409) {
      return res.status(err.status).json({ error: { message: err.message } });
    }
    next(err);
  }
});

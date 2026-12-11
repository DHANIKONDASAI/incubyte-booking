import { Router } from "express";
import { prisma } from "../lib/prisma";

export const bookingsRouter = Router({ mergeParams: true });

bookingsRouter.post("/", async (req, res, next) => {
  const eventId = Number(req.params.eventId);
  const { userId } = req.body;

  try {
    const booking = await prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId } });

      if (!event || event.seatsLeft < 1) {
        const err = Object.assign(new Error("No seats available"), { status: 409 });
        throw err;
      }

      await tx.event.update({
        where: { id: eventId },
        data: { seatsLeft: { decrement: 1 } },
      });

      return tx.booking.create({
        data: {
          userId,
          eventId,
          seats: 1,
          totalPrice: event.price,
        },
      });
    });

    res.status(201).json(booking);
  } catch (err: any) {
    if (err.status === 409) {
      return res.status(409).json({ error: { message: err.message } });
    }
    next(err);
  }
});

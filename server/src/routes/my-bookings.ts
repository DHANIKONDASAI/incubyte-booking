import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth } from "../middleware/auth";

export const myBookingsRouter = Router();

myBookingsRouter.get("/me", requireAuth, async (req, res, next) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: { userId: req.user!.sub },
      orderBy: { createdAt: "desc" },
    });
    res.json(bookings);
  } catch (err) {
    next(err);
  }
});

myBookingsRouter.delete("/:id", requireAuth, async (req, res, next) => {
  const bookingId = Number(req.params.id);
  const callerId = req.user!.sub;

  try {
    const booking = await prisma.booking.findUnique({ where: { id: bookingId } });

    if (!booking) {
      return res.status(404).json({ error: { message: "Booking not found" } });
    }
    if (booking.userId !== callerId) {
      return res.status(403).json({ error: { message: "Forbidden" } });
    }
    if (booking.status === "cancelled") {
      return res.status(409).json({ error: { message: "Booking already cancelled" } });
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsLeft: { increment: booking.seats } },
      });
      return tx.booking.update({
        where: { id: bookingId },
        data: { status: "cancelled" },
      });
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

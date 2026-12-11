import { Router } from "express";
import { prisma } from "../lib/prisma";
import { requireAuth } from "../middleware/auth";

export const myBookingsRouter = Router();

async function listBookings(req: any, res: any, next: any) {
  try {
    const bookings = await prisma.booking.findMany({
      where: { userId: req.user!.sub },
      include: { event: { select: { id: true, name: true, startsAt: true } } },
      orderBy: { createdAt: "desc" },
    });
    res.json(bookings);
  } catch (err) {
    next(err);
  }
}

myBookingsRouter.get("/mine", requireAuth, listBookings);
myBookingsRouter.get("/me", requireAuth, listBookings);

async function cancelBooking(req: any, res: any, next: any) {
  const bookingId = Number(req.params.id);
  const callerId = req.user!.sub;

  try {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { event: true },
    });

    if (!booking) {
      return res.status(404).json({ error: { message: "Booking not found" } });
    }
    if (booking.userId !== callerId) {
      return res.status(403).json({ error: { message: "Forbidden" } });
    }
    if (booking.status === "cancelled") {
      return res.status(409).json({ error: { message: "Booking already cancelled" } });
    }
    if (booking.event.startsAt <= new Date()) {
      return res.status(409).json({ error: { message: "Event has already started" } });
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
}

myBookingsRouter.post("/:id/cancel", requireAuth, cancelBooking);
myBookingsRouter.delete("/:id", requireAuth, cancelBooking);

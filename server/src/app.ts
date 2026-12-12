import express from "express";
import { bookingsRouter } from "./routes/bookings";
import { myBookingsRouter } from "./routes/my-bookings";
import { authRouter } from "./routes/auth";
import { eventsRouter } from "./routes/events";

export const app = express();

app.use(express.json());

app.use("/api/bookings", myBookingsRouter);
app.use("/api/events/:eventId/bookings", bookingsRouter);
app.use("/api/events", eventsRouter);
app.use("/api/auth", authRouter);

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// 404
app.use((_req, res) => {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found" } });
});

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  const status = (err as any).status ?? 500;
  const body: any = { error: { message: err.message || "Internal server error" } };
  if (status >= 500) {
    body.error.code = "INTERNAL_ERROR";
  }
  if (process.env.NODE_ENV !== "production") {
    body.error.stack = err.stack;
  }
  res.status(status).json(body);
});

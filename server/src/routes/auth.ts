import { Router } from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";

export const authRouter = Router();

authRouter.post("/register", async (req, res, next) => {
  const { email, password, name } = req.body;

  try {
    const hashed = await bcrypt.hash(password, 10);
    const { password: _, ...user } = await prisma.user.create({
      data: { email, password: hashed, name },
    });
    res.status(201).json(user);
  } catch (err: any) {
    if (err.code === "P2002") {
      return res.status(409).json({ error: { message: "Email already registered" } });
    }
    next(err);
  }
});

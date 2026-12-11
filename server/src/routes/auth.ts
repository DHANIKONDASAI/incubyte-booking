import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma";

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-secret-change-in-production";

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

authRouter.post("/login", async (req, res, next) => {
  const { email, password } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: { message: "Invalid credentials" } });
    }
    const token = jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token });
  } catch (err) {
    next(err);
  }
});

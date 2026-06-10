import { Router } from "express";
import { db, usersTable, tasksTable, platformsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { CreateUserBody, GetUserParams, DeleteUserParams } from "@workspace/api-zod";
import { runOnboardingTask, runOffboardingTask } from "../lib/rpa-engine";

const router = Router();

router.get("/", async (req, res) => {
  const users = await db.select().from(usersTable).orderBy(desc(usersTable.createdAt));
  res.json(users.map((u) => ({
    id: u.id,
    firstName: u.firstName,
    lastName: u.lastName,
    email: u.email,
    department: u.department,
    role: u.role,
    status: u.status,
    createdAt: u.createdAt.toISOString(),
    updatedAt: u.updatedAt.toISOString(),
  })));
});

router.post("/", async (req, res) => {
  const parsed = CreateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }

  const { firstName, lastName, email, department, role } = parsed.data;

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (existing) {
    res.status(400).json({ error: "A user with this email already exists" });
    return;
  }

  const [user] = await db.insert(usersTable).values({ firstName, lastName, email, department, role, status: "pending" }).returning();

  const platforms = await db.select().from(platformsTable).where(eq(platformsTable.status, "active"));

  const [task] = await db.insert(tasksTable).values({
    type: "onboarding",
    userId: user.id,
    userName: `${firstName} ${lastName}`,
    status: "queued",
    platformsTotal: platforms.length,
    platformsDone: 0,
  }).returning();

  setImmediate(() => runOnboardingTask(task.id, user.id));

  res.status(201).json({
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    department: user.department,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  });
});

router.get("/:id", async (req, res) => {
  const parsed = GetUserParams.safeParse({ id: Number(req.params["id"]) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, parsed.data.id));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json({
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    department: user.department,
    role: user.role,
    status: user.status,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  });
});

router.delete("/:id", async (req, res) => {
  const parsed = DeleteUserParams.safeParse({ id: Number(req.params["id"]) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, parsed.data.id));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const platforms = await db.select().from(platformsTable).where(eq(platformsTable.status, "active"));

  const [task] = await db.insert(tasksTable).values({
    type: "offboarding",
    userId: user.id,
    userName: `${user.firstName} ${user.lastName}`,
    status: "queued",
    platformsTotal: platforms.length,
    platformsDone: 0,
  }).returning();

  setImmediate(() => runOffboardingTask(task.id, user.id));

  res.json({
    id: task.id,
    type: task.type,
    userId: task.userId,
    userName: task.userName,
    status: task.status,
    platformsTotal: task.platformsTotal,
    platformsDone: task.platformsDone,
    startedAt: task.startedAt ? task.startedAt.toISOString() : null,
    completedAt: task.completedAt ? task.completedAt.toISOString() : null,
    createdAt: task.createdAt.toISOString(),
  });
});

export default router;

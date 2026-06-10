import { Router, type IRouter } from "express";
import healthRouter from "./health";
import usersRouter from "./users";
import platformsRouter from "./platforms";
import tasksRouter from "./tasks";
import logsRouter from "./logs";
import dashboardRouter from "./dashboard";
import mockRouter from "./mock";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/users", usersRouter);
router.use("/platforms", platformsRouter);
router.use("/tasks", tasksRouter);
router.use("/logs", logsRouter);
router.use("/dashboard", dashboardRouter);
router.use("/mock", mockRouter);

export default router;

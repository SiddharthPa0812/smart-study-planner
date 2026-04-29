import { Router } from "express";
import { Task } from "../models/Task.js";
import { buildWeeklyPlan } from "../services/plannerService.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const availableHoursPerDay = Number(req.query.hoursPerDay || 3);
    const tasks = await Task.find({ user: req.userId, status: "pending" }).populate("subject");
    const plan = buildWeeklyPlan(tasks, availableHoursPerDay);
    res.json(plan);
  })
);

export default router;

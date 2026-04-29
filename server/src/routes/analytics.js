import { Router } from "express";
import { Task } from "../models/Task.js";
import { StudySession } from "../models/StudySession.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const [tasks, sessions] = await Promise.all([
      Task.find({ user: req.userId }),
      StudySession.find({ user: req.userId })
    ]);

    const pendingHours = tasks
      .filter((t) => t.status === "pending")
      .reduce((acc, t) => acc + t.estimatedHours, 0);

    const completedTasks = tasks.filter((t) => t.status === "done").length;
    const completionRate = tasks.length
      ? Math.round((completedTasks / tasks.length) * 100)
      : 0;

    const studiedHours = sessions.reduce((acc, s) => acc + s.durationMinutes / 60, 0);

    res.json({
      totalTasks: tasks.length,
      completedTasks,
      completionRate,
      pendingHours: Number(pendingHours.toFixed(1)),
      studiedHours: Number(studiedHours.toFixed(1))
    });
  })
);

export default router;

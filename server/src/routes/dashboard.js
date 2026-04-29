import { Router } from "express";
import { Subject } from "../models/Subject.js";
import { Task } from "../models/Task.js";
import { StudySession } from "../models/StudySession.js";
import { buildWeeklyPlan } from "../services/plannerService.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const hoursPerDay = Number(req.query.hoursPerDay || 3);
    const [subjects, tasks, sessions] = await Promise.all([
      Subject.find({ user: req.userId }).sort({ createdAt: -1 }),
      Task.find({ user: req.userId }).populate("subject").sort({ dueDate: 1 }),
      StudySession.find({ user: req.userId })
        .populate("subject")
        .sort({ sessionDate: -1 })
        .limit(30)
    ]);

    const pendingTasks = tasks.filter((task) => task.status === "pending");
    const completionRate = tasks.length
      ? Math.round((tasks.filter((t) => t.status === "done").length / tasks.length) * 100)
      : 0;
    const pendingHours = pendingTasks.reduce((acc, t) => acc + t.estimatedHours, 0);
    const studiedHours = sessions.reduce((acc, s) => acc + s.durationMinutes / 60, 0);

    res.json({
      subjects,
      tasks,
      sessions,
      plan: buildWeeklyPlan(pendingTasks, hoursPerDay),
      analytics: {
        totalTasks: tasks.length,
        completionRate,
        pendingHours: Number(pendingHours.toFixed(1)),
        studiedHours: Number(studiedHours.toFixed(1))
      }
    });
  })
);

export default router;

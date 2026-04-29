import { Router } from "express";
import { Subject } from "../models/Subject.js";
import { Task } from "../models/Task.js";
import { StudySession } from "../models/StudySession.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
router.use(requireAuth);

const addDays = (date, days) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

const hoursForSubject = (subject) => {
  const base = Math.max(1, Math.min(3, Number(subject.weeklyTargetHours || 5) / 3));
  if (subject.difficulty === "hard") return Number((base + 0.5).toFixed(1));
  if (subject.difficulty === "easy") return Number((base - 0.3).toFixed(1));
  return Number(base.toFixed(1));
};

router.post(
  "/generate-week",
  asyncHandler(async (req, res) => {
    const subjects = await Subject.find({ user: req.userId });
    if (!subjects.length) {
      return res.status(400).json({ message: "Add at least one subject first." });
    }

    const created = [];
    for (const [index, subject] of subjects.entries()) {
      const sprintHours = hoursForSubject(subject);
      const dueBase = index + 1;
      const templates = [
        `Core Revision - ${subject.name}`,
        `Practice Set - ${subject.name}`
      ];
      for (const [idx, title] of templates.entries()) {
        const task = await Task.create({
          user: req.userId,
          title,
          subject: subject._id,
          dueDate: addDays(new Date(), dueBase + idx * 2),
          estimatedHours: sprintHours,
          priority: subject.difficulty === "hard" ? 4 : 3,
          status: "pending"
        });
        created.push(task);
      }
    }

    return res.json({
      message: `Automation complete. ${created.length} tasks generated.`,
      createdCount: created.length
    });
  })
);

router.post(
  "/quick-session",
  asyncHandler(async (req, res) => {
    const subjects = await Subject.find({ user: req.userId }).sort({ createdAt: 1 });
    if (!subjects.length) {
      return res.status(400).json({ message: "Add at least one subject first." });
    }

    const subjectId = req.body.subject || subjects[0]._id;
    const ownedSubject = subjects.find((s) => String(s._id) === String(subjectId));
    if (!ownedSubject) {
      return res.status(400).json({ message: "Invalid subject." });
    }

    const session = await StudySession.create({
      user: req.userId,
      subject: ownedSubject._id,
      durationMinutes: Number(req.body.durationMinutes || 45),
      focusScore: Number(req.body.focusScore || 7),
      notes: req.body.notes || "Quick session auto-logged."
    });

    const populated = await session.populate("subject");
    return res.status(201).json(populated);
  })
);

export default router;


import { Router } from "express";
import { Task } from "../models/Task.js";
import { Subject } from "../models/Subject.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
router.use(requireAuth);

const addDays = (date, days) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

const defaultHoursByDifficulty = (difficulty) => {
  if (difficulty === "hard") return 2.5;
  if (difficulty === "easy") return 1.2;
  return 1.8;
};

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const tasks = await Task.find({ user: req.userId }).populate("subject").sort({ dueDate: 1 });
    res.json(tasks);
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const subject = await Subject.findOne({ _id: req.body.subject, user: req.userId });
    if (!subject) return res.status(400).json({ message: "Invalid subject." });
    const task = await Task.create({
      user: req.userId,
      title: req.body.title,
      subject: req.body.subject,
      dueDate: req.body.dueDate || addDays(new Date(), 3),
      estimatedHours: Number(req.body.estimatedHours || defaultHoursByDifficulty(subject.difficulty)),
      priority: Number(req.body.priority || (subject.difficulty === "hard" ? 4 : 3)),
      status: req.body.status || "pending"
    });
    const populated = await task.populate("subject");
    res.status(201).json(populated);
  })
);

router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const { title, subject, dueDate, estimatedHours, priority, status } = req.body;

    if (subject) {
      const found = await Subject.findOne({ _id: subject, user: req.userId });
      if (!found) return res.status(400).json({ message: "Invalid subject." });
    }

    const updatePayload = {
      title,
      subject,
      dueDate,
      estimatedHours:
        estimatedHours === undefined || estimatedHours === "" ? undefined : Number(estimatedHours),
      priority: priority === undefined || priority === "" ? undefined : Number(priority),
      status
    };
    Object.keys(updatePayload).forEach((key) => {
      if (updatePayload[key] === undefined) delete updatePayload[key];
    });

    const updated = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      updatePayload,
      { new: true }
    ).populate("subject");
    if (!updated) return res.status(404).json({ message: "Task not found." });
    res.json(updated);
  })
);

router.patch(
  "/:id/status",
  asyncHandler(async (req, res) => {
    const { status } = req.body;
    const updated = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      { status },
      { new: true }
    ).populate("subject");
    if (!updated) return res.status(404).json({ message: "Task not found." });
    res.json(updated);
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const deleted = await Task.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!deleted) return res.status(404).json({ message: "Task not found." });
    res.status(204).send();
  })
);

export default router;

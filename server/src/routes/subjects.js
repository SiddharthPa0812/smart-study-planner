import { Router } from "express";
import { Subject } from "../models/Subject.js";
import { Task } from "../models/Task.js";
import { StudySession } from "../models/StudySession.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const subjects = await Subject.find({ user: req.userId }).sort({ createdAt: -1 });
    res.json(subjects);
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const subject = await Subject.create({ ...req.body, user: req.userId });
    res.status(201).json(subject);
  })
);

router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const { name, weeklyTargetHours, difficulty } = req.body;
    const updated = await Subject.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      { name, weeklyTargetHours, difficulty },
      { new: true }
    );
    if (!updated) return res.status(404).json({ message: "Subject not found." });
    res.json(updated);
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const subject = await Subject.findOneAndDelete({ _id: id, user: req.userId });
    if (!subject) return res.status(404).json({ message: "Subject not found." });
    await Promise.all([
      Task.deleteMany({ subject: id, user: req.userId }),
      StudySession.deleteMany({ subject: id, user: req.userId })
    ]);
    res.status(204).send();
  })
);

export default router;

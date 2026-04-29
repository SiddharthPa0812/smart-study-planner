import { Router } from "express";
import { StudySession } from "../models/StudySession.js";
import { Subject } from "../models/Subject.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const sessions = await StudySession.find({ user: req.userId })
      .populate("subject")
      .sort({ sessionDate: -1 })
      .limit(30);
    res.json(sessions);
  })
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const subject = await Subject.findOne({ _id: req.body.subject, user: req.userId });
    if (!subject) return res.status(400).json({ message: "Invalid subject." });
    const session = await StudySession.create({ ...req.body, user: req.userId });
    const populated = await session.populate("subject");
    res.status(201).json(populated);
  })
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const deleted = await StudySession.findOneAndDelete({
      _id: req.params.id,
      user: req.userId
    });
    if (!deleted) return res.status(404).json({ message: "Session not found." });
    res.status(204).send();
  })
);

export default router;

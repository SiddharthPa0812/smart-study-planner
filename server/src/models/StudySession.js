import mongoose from "mongoose";

const studySessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true },
    durationMinutes: { type: Number, required: true, min: 1 },
    focusScore: { type: Number, min: 1, max: 10, default: 7 },
    notes: { type: String, trim: true, default: "" },
    sessionDate: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

export const StudySession = mongoose.model("StudySession", studySessionSchema);

import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true },
    dueDate: { type: Date, required: true },
    estimatedHours: { type: Number, required: true, min: 0.5 },
    priority: { type: Number, min: 1, max: 5, default: 3 },
    status: { type: String, enum: ["pending", "done"], default: "pending" }
  },
  { timestamps: true }
);

export const Task = mongoose.model("Task", taskSchema);

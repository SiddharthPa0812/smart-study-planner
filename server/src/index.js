import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/auth.js";
import subjectRoutes from "./routes/subjects.js";
import taskRoutes from "./routes/tasks.js";
import sessionRoutes from "./routes/sessions.js";
import analyticsRoutes from "./routes/analytics.js";
import planRoutes from "./routes/plan.js";
import dashboardRoutes from "./routes/dashboard.js";
import automationRoutes from "./routes/automation.js";

dotenv.config();

const app = express();
const preferredPort = Number(process.env.PORT || 5000);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const isLocalhost =
        /^http:\/\/localhost:\d+$/.test(origin) ||
        /^http:\/\/127\.0\.0\.1:\d+$/.test(origin);
      const isExplicitClient = origin === process.env.CLIENT_ORIGIN;
      if (isLocalhost || isExplicitClient) return callback(null, true);
      return callback(new Error("CORS blocked for this origin."));
    }
  })
);
app.use(express.json());

app.get("/api/health", (_, res) => {
  res.json({
    ok: true,
    service: "smart-study-planner-api",
    dbState: ["disconnected", "connected", "connecting", "disconnecting"][
      mongoose.connection.readyState
    ]
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/plan", planRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/automation", automationRoutes);

app.use((err, _, res, __) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || "Something went wrong." });
});

const startServer = (portToTry, mongoUri) => {
  const server = app.listen(portToTry, () => {
    console.log(`Server running on http://localhost:${portToTry}`);
    console.log(`MongoDB connected: ${mongoUri}`);
  });

  server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      console.warn(`Port ${portToTry} busy, trying ${portToTry + 1}...`);
      startServer(portToTry + 1, mongoUri);
      return;
    }
    throw error;
  });
};

connectDB()
  .then((mongoUri) => startServer(preferredPort, mongoUri))
  .catch((error) => {
    console.error("Database connection failed:", error.message);
    console.error(
      "Start local MongoDB service or set MONGO_URI in server/.env for your cluster."
    );
    process.exit(1);
  });

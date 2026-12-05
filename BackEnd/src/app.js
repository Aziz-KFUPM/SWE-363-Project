import "./config/env.js";
import express from "express";
import connectDB from "./config/db.js";
import cors from "cors";
import cookieParser from "cookie-parser";
import sanitize from "./middleware/sanitize.js";
import notFound from "./middleware/notFound.js";
import errorHandler from "./middleware/errorHandler.js";
import authRoutes from "./routes/auth.routes.js";
import profileRoutes from "./routes/profile.routes.js";
import myRoutes from "./routes/my.routes.js";
import attendanceRoutes from "./routes/attendance.routes.js";
import worksitesRoutes from "./routes/worksites.routes.js";
import weatherRoutes from "./routes/weather.routes.js";
import tasksRoutes from "./routes/tasks.routes.js";
import checklistsRoutes from "./routes/checklists.routes.js";
import incidentsRoutes from "./routes/incidents.routes.js";
import liveBoardRoutes from "./routes/liveBoard.routes.js";
import reportsRoutes from "./routes/reports.routes.js";
import usersRoutes from "./routes/users.routes.js";
import rulesRoutes from "./routes/rules.routes.js";
import notificationsRoutes from "./routes/notifications.routes.js";

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173", credentials: true }));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(sanitize);

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

// Make sure MongoDB is connected before any route runs (Vercel may load app.js without server.js)
app.use(async (req, res, next) => {
  await connectDB();
  next();
});

// Aziz: auth, profile, worker day and task actions
app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/my", myRoutes);
app.use("/api/tasks", attendanceRoutes);

// Abdulrahman: worksites, weather, scheduling, checklists
app.use("/api/worksites", worksitesRoutes);
app.use("/api/weather", weatherRoutes);
app.use("/api/tasks", tasksRoutes);
app.use("/api/checklists", checklistsRoutes);

// Abdulaziz: incidents, live board, reports, users, rules, notifications
app.use("/api/incidents", incidentsRoutes);
app.use("/api/live-board", liveBoardRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/rules", rulesRoutes);
app.use("/api/notifications", notificationsRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;

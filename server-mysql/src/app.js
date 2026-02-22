import express from "express";
import cors from "cors";
import morgan from "morgan";
import authRoutes from "./routes/auth.routes.js";
import complaintRoutes from "./routes/complaint.routes.js";
import assignmentRoutes from "./routes/assignment.routes.js";
import inventoryRoutes from "./routes/inventory.routes.js";
import feedbackRoutes from "./routes/feedback.routes.js";
import vendorRoutes from "./routes/vendor.routes.js";
import billingRoutes from "./routes/billing.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import { errorHandler, notFound } from "./middleware/error.js";
import { query } from "./config/db.js";

const app = express();

const allowedOrigins = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost",
  "http://127.0.0.1"
]);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || origin === "null" || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    }
  })
);
app.use(express.json({ limit: "12mb" }));
app.use(morgan("dev"));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "GBU Service API (MySQL)" });
});

app.get("/api/public/active-requests", async (_req, res, next) => {
  try {
    const rows = await query(
      "SELECT COUNT(*) AS count FROM complaints WHERE status IN ('new','assigned','in_progress')"
    );
    res.json({ activeRequests: Number(rows?.[0]?.count || 0) });
  } catch (error) {
    next(error);
  }
});

app.get("/api/public/metrics", async (_req, res, next) => {
  try {
    const [totalRows, completedRows, activeRows] = await Promise.all([
      query("SELECT COUNT(*) AS count FROM complaints"),
      query("SELECT COUNT(*) AS count FROM complaints WHERE status = 'completed'"),
      query("SELECT COUNT(*) AS count FROM complaints WHERE status IN ('new','assigned','in_progress')")
    ]);

    const totalComplaints = Number(totalRows?.[0]?.count || 0);
    const completedComplaints = Number(completedRows?.[0]?.count || 0);
    const activeRequests = Number(activeRows?.[0]?.count || 0);
    const resolutionRate = totalComplaints > 0 ? Number(((completedComplaints / totalComplaints) * 100).toFixed(1)) : 0;

    res.json({
      totalComplaints,
      completedComplaints,
      activeRequests,
      resolutionRate
    });
  } catch (error) {
    next(error);
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/complaints", complaintRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/vendor", vendorRoutes);
app.use("/api/billing", billingRoutes);
app.use("/api/admin", adminRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;

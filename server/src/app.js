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
import { notFound, errorHandler } from "./middleware/error.middleware.js";
import Complaint from "./models/Complaint.js";

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || "*" }));
app.use(express.json());
app.use(morgan("dev"));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "GBU Service API (MongoDB)" });
});

app.get("/api/public/active-requests", async (_req, res, next) => {
  try {
    const activeRequests = await Complaint.countDocuments({
      status: { $in: ["new", "assigned", "in_progress"] }
    });
    res.json({ activeRequests });
  } catch (error) {
    next(error);
  }
});

app.get("/api/public/metrics", async (_req, res, next) => {
  try {
    const [totalComplaints, completedComplaints, activeRequests] = await Promise.all([
      Complaint.countDocuments({}),
      Complaint.countDocuments({ status: "completed" }),
      Complaint.countDocuments({ status: { $in: ["new", "assigned", "in_progress"] } })
    ]);

    const resolutionRate =
      totalComplaints > 0 ? Number(((completedComplaints / totalComplaints) * 100).toFixed(1)) : 0;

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

app.use(notFound);
app.use(errorHandler);

export default app;

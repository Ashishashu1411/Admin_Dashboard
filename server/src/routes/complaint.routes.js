import { Router } from "express";
import {
  createComplaint,
  dashboardMetrics,
  getComplaints,
  updateComplaintStatus
} from "../controllers/complaint.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";

const router = Router();

router.use(protect);
router.post("/", authorize("user", "admin"), createComplaint);
router.get("/", getComplaints);
router.patch("/:id/status", authorize("admin", "technician"), updateComplaintStatus);
router.get("/metrics/overview", authorize("admin"), dashboardMetrics);

export default router;

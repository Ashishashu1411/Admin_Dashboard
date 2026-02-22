import { Router } from "express";
import {
  createComplaint,
  getComplaintLocationOptions,
  getComplaints,
  metrics,
  updateComplaintStatus,
  workflowAction
} from "../controllers/complaint.controller.js";
import { protect } from "../middleware/auth.js";
import { authorize } from "../middleware/role.js";
import { REQUESTER_ROLES } from "../utils/roles.js";

const router = Router();
router.use(protect);
router.post("/", authorize(...REQUESTER_ROLES, "admin", "user"), createComplaint);
router.get("/", getComplaints);
router.get("/location-options", getComplaintLocationOptions);
router.patch("/:id/status", authorize("admin", "technician"), updateComplaintStatus);
router.patch("/:id/workflow", authorize("admin", "caretaker", "warden"), workflowAction);
router.get("/metrics/overview", authorize("admin"), metrics);
export default router;

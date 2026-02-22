import { Router } from "express";
import {
  assignTechnician,
  getAssignments,
  updateAssignment
} from "../controllers/assignment.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";

const router = Router();

router.use(protect);
router.post("/", authorize("admin", "vendor"), assignTechnician);
router.get("/", authorize("admin", "vendor", "technician"), getAssignments);
router.patch("/:id", authorize("technician", "admin"), updateAssignment);

export default router;

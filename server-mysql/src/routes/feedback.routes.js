import { Router } from "express";
import { createFeedback, getFeedback } from "../controllers/feedback.controller.js";
import { protect } from "../middleware/auth.js";
import { authorize } from "../middleware/role.js";
import { REQUESTER_ROLES } from "../utils/roles.js";

const router = Router();
router.use(protect);
router.post("/", authorize(...REQUESTER_ROLES, "user"), createFeedback);
router.get("/", authorize("admin", "vendor", "technician"), getFeedback);
export default router;

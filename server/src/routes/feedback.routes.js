import { Router } from "express";
import { createFeedback, getFeedback } from "../controllers/feedback.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";

const router = Router();

router.use(protect);
router.post("/", authorize("user"), createFeedback);
router.get("/", authorize("admin", "vendor", "technician"), getFeedback);

export default router;

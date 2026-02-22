import { Router } from "express";
import { addTechnician, getOverview } from "../controllers/vendor.controller.js";
import { protect } from "../middleware/auth.js";
import { authorize } from "../middleware/role.js";

const router = Router();
router.use(protect, authorize("vendor"));
router.get("/overview", getOverview);
router.post("/technicians", addTechnician);
export default router;

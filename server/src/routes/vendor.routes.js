import { Router } from "express";
import { addTechnician, getVendorOverview } from "../controllers/vendor.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";

const router = Router();

router.use(protect, authorize("vendor"));
router.get("/overview", getVendorOverview);
router.post("/technicians", addTechnician);

export default router;

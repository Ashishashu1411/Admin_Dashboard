import { Router } from "express";
import {
  createInventoryItem,
  getInventoryItems,
  lowStockAlerts,
  updateInventoryItem
} from "../controllers/inventory.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";

const router = Router();

router.use(protect);
router.post("/", authorize("admin", "vendor"), createInventoryItem);
router.get("/", authorize("admin", "vendor"), getInventoryItems);
router.patch("/:id", authorize("admin", "vendor"), updateInventoryItem);
router.get("/alerts/low-stock", authorize("admin", "vendor"), lowStockAlerts);

export default router;

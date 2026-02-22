import { Router } from "express";
import { createInventoryItem, getInventory, lowStock, updateInventory } from "../controllers/inventory.controller.js";
import { protect } from "../middleware/auth.js";
import { authorize } from "../middleware/role.js";

const router = Router();
router.use(protect);
router.post("/", authorize("admin", "vendor"), createInventoryItem);
router.get("/", authorize("admin", "vendor"), getInventory);
router.patch("/:id", authorize("admin", "vendor"), updateInventory);
router.get("/alerts/low-stock", authorize("admin", "vendor"), lowStock);
export default router;

import { Router } from "express";
import { generateInvoice, getInvoices, updateInvoiceAmount } from "../controllers/billing.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/role.middleware.js";

const router = Router();

router.use(protect);
router.post("/invoices", authorize("admin"), generateInvoice);
router.get("/invoices", authorize("admin", "vendor"), getInvoices);
router.patch("/invoices/:id/amount", authorize("admin"), updateInvoiceAmount);

export default router;

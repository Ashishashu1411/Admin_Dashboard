import { Router } from "express";
import {
  createTechnician,
  deleteTechnician,
  getStudentByRoll,
  getProfile,
  listUsers,
  login,
  me,
  register,
  requestResetOtp,
  resetPassword,
  updateProfile,
  updateTechnician,
  updateUserRole,
  verifyResetOtp
} from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.js";
import { authorize } from "../middleware/role.js";

const router = Router();
router.post("/register", register);
router.post("/login", login);
router.post("/forgot-password/request-otp", requestResetOtp);
router.post("/forgot-password/verify-otp", verifyResetOtp);
router.post("/forgot-password/reset", resetPassword);
router.get("/students/by-roll/:rollNumber", protect, authorize("admin", "student", "faculty", "user"), getStudentByRoll);
router.get("/me", protect, me);
router.get("/profile", protect, getProfile);
router.patch("/profile", protect, updateProfile);
router.get("/users", protect, authorize("admin", "vendor", "caretaker", "warden"), listUsers);
router.patch("/users/:id/role", protect, authorize("admin"), updateUserRole);
router.post("/technicians", protect, authorize("admin", "caretaker"), createTechnician);
router.patch("/technicians/:id", protect, authorize("admin", "caretaker"), updateTechnician);
router.delete("/technicians/:id", protect, authorize("admin", "caretaker"), deleteTechnician);
export default router;

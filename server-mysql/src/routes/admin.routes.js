import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { authorize } from "../middleware/role.js";
import {
  addStudentData,
  adminDeleteUser,
  createLocationOption,
  deleteStudentData,
  deleteLocationOption,
  getLocationOptions,
  listStudentsData,
  updateStudentData,
  updateLocationOption
} from "../controllers/admin.controller.js";

const router = Router();

router.use(protect, authorize("admin"));
router.get("/location-options", getLocationOptions);
router.post("/location-options", createLocationOption);
router.patch("/location-options/:id", updateLocationOption);
router.delete("/location-options/:id", deleteLocationOption);
router.get("/students-data", listStudentsData);
router.post("/students-data", addStudentData);
router.patch("/students-data/:rollNumber", updateStudentData);
router.delete("/students-data/:rollNumber", deleteStudentData);
router.delete("/users/:id", adminDeleteUser);

export default router;

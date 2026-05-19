import express from "express";
import { protect } from "../middlewares/authMiddleware.js";
import {
  getAllFacilities,
  approveFacility,
  rejectFacility,
  getDashboardStats,
  getAllDonors,
  approveDonor,
  rejectDonor,
  getPendingDonors,
  getAllDonorsWithStatus,
} from "../controllers/adminController.js";

const router = express.Router();

router.get("/facilities", protect, getAllFacilities);
router.put("/facility/approve/:id",protect,  approveFacility);
router.put("/facility/reject/:id", protect, rejectFacility);
router.get("/dashboard", protect, getDashboardStats);
router.get("/donors", protect, getAllDonors);

// Donor approval routes
router.get("/donors/pending", protect, getPendingDonors);
router.get("/donors/all", protect, getAllDonorsWithStatus);
router.put("/donor/approve/:id", protect, approveDonor);
router.put("/donor/reject/:id", protect, rejectDonor);


export default router;

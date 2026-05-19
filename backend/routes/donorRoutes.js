import express from "express";
import { getDonorCamps, getDonorHistory, getDonorProfile, getDonorStats, updateDonorProfile, registerForCamp, getUrgentRequests, scheduleUrgentRequest } from "../controllers/donorController.js";
import { protectDonor } from "../middlewares/donorMiddleware.js";


const router = express.Router();

router.get("/profile", protectDonor, getDonorProfile)

router.put("/profile", protectDonor, updateDonorProfile);

router.get("/camps", protectDonor, getDonorCamps);

router.post("/camps/:id/register", protectDonor, registerForCamp);

router.get("/requests", protectDonor, getUrgentRequests);
router.post("/requests/:id/schedule", protectDonor, scheduleUrgentRequest);

router.get("/history", protectDonor, getDonorHistory);

router.get("/stats", protectDonor, getDonorStats);



export default router;

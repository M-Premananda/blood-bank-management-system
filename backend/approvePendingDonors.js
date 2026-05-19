/**
 * One-time: approve all pending donors so they can log in.
 * Run from backend folder: node approvePendingDonors.js
 */
import mongoose from "mongoose";
import dotenv from "dotenv";
import Donor from "./models/donorModel.js";

dotenv.config();

await mongoose.connect(process.env.MONGO_URI);
const result = await Donor.updateMany(
  { status: "pending" },
  { $set: { status: "approved", approvedAt: new Date() } }
);
console.log(`Approved ${result.modifiedCount} pending donor(s).`);
await mongoose.disconnect();
process.exit(0);

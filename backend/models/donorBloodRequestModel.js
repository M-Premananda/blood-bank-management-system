import mongoose from "mongoose";

const donorBloodRequestSchema = new mongoose.Schema(
  {
    facilityId: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'Facility', 
      required: true 
    },
    bloodType: { 
      type: String, 
      required: true,
      enum: ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"]
    },
    urgency: { 
      type: String, 
      enum: ['Normal', 'Urgent', 'Critical'], 
      default: 'Normal' 
    },
    unitsRequired: { 
      type: Number, 
      required: true,
      min: 1
    },
    unitsFulfilled: {
      type: Number,
      default: 0
    },
    status: { 
      type: String, 
      enum: ['Open', 'Fulfilled', 'Closed'], 
      default: 'Open' 
    },
    scheduledDonors: [
      {
        donorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Donor' },
        scheduledAt: { type: Date, default: Date.now },
        status: { type: String, enum: ['Pending', 'Completed', 'No Show'], default: 'Pending' }
      }
    ],
    notes: {
      type: String,
      trim: true
    }
  },
  { timestamps: true }
);

export default mongoose.model("DonorBloodRequest", donorBloodRequestSchema);

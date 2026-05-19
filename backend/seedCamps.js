import mongoose from "mongoose";
import dotenv from "dotenv";
import BloodCamp from "./models/bloodCampModel.js";
import Facility from "./models/facilityModel.js";

dotenv.config();

mongoose.connect(process.env.MONGO_URI).then(async () => {
  const facility = await Facility.findOne({});
  
  if (!facility) {
    console.log("No facility found. Please create a facility first.");
    process.exit(1);
  }

  const camps = [
    {
      hospital: facility._id,
      title: "City Center Blood Drive",
      description: "Join us at the heart of the city for our annual mega blood donation drive. Help us save lives!",
      date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      time: { start: "09:00", end: "17:00" },
      location: {
        venue: "City Hall Community Center",
        city: "Metropolis",
        state: "NY",
        pincode: "100001",
      },
      expectedDonors: 100,
      actualDonors: 0,
      status: "Upcoming",
    },
    {
      hospital: facility._id,
      title: "University Campus Donation Camp",
      description: "Calling all students! Participate in our semester blood donation camp. Snacks and certificates provided.",
      date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days from now
      time: { start: "10:00", end: "16:00" },
      location: {
        venue: "Student Union Building",
        city: "College Town",
        state: "MA",
        pincode: "021345",
      },
      expectedDonors: 50,
      actualDonors: 0,
      status: "Upcoming",
    },
    {
      hospital: facility._id,
      title: "Weekend Corporate Challenge",
      description: "A special weekend drive for corporate professionals. Take an hour out of your weekend to make a difference.",
      date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
      time: { start: "08:00", end: "14:00" },
      location: {
        venue: "Tech Park Block C",
        city: "Silicon Valley",
        state: "CA",
        pincode: "940001",
      },
      expectedDonors: 75,
      actualDonors: 0,
      status: "Upcoming",
    }
  ];

  await BloodCamp.insertMany(camps);
  console.log("Successfully seeded 3 blood camps!");
  process.exit(0);
}).catch((err) => {
  console.error("Database error:", err);
  process.exit(1);
});

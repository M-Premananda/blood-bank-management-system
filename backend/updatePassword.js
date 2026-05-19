import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
dotenv.config();

mongoose.connect(process.env.MONGO_URI).then(async () => {
  const salt = await bcrypt.genSalt(12);
  const hash = await bcrypt.hash("password123", salt);
  await mongoose.connection.db.collection("facilities").updateOne({email: "saikumari@gmail.com"}, {$set: {password: hash}});
  console.log("Password updated");
  process.exit(0);
});

const dotenv = require("dotenv");
const mongoose = require("mongoose");
const User = require("../src/models/User");
const connectDB = require("../src/config/db");

dotenv.config();

const seedAdmin = async () => {
  try {
    await connectDB();

    const existingAdmin = await User.findOne({ role: "admin" });

    if (existingAdmin) {
      console.log("Admin already seeded");
      await mongoose.disconnect();
      process.exit(0);
    }

    const admin = await User.create({
      name: "Toptel Admin",
      email: "admin@toptel.com",
      password: "Admin@123",
      role: "admin",
    });

    console.log("Admin seeded successfully");
    console.log(`Email: ${admin.email}`);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Error seeding admin:", error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
};

seedAdmin();
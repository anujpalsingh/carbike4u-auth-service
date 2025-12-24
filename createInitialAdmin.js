import { ROLES } from "./constant.js";
import User from "./src/models/user/User.js";
import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { generateJwtToken } from "./src/utils/helper.js";

dotenv.config();

const MONGO_URL = process.env.MONGODB_URL;

export const createInitialAdmin = async () => {
  try {
    const adminPhone = process.env.ADMIN_PHONE;
    const email = process.env.ADMIN_EMAIL;
    const adminName = process.env.ADMIN_NAME;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminPhone || !email || !adminPassword) {
      return;
    }

    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    const existing = await User.findOne({
      phoneNumber: adminPhone,
      role: ROLES.ADMIN,
    });
    if (!existing) {
      const user = await User.create({
        name: adminName,
        phoneNumber: adminPhone,
        role: ROLES.ADMIN,
        email: email,
        password: hashedPassword,
      });
      const token = await generateJwtToken(
        {
          _id: user._id,
          role: user.role,
        },
      );
      user.token.push(token);
      await user.save();

      console.log(`Initial admin created (${adminPhone})`);
    } else {
      console.log(`Admin already exists (${adminPhone})`);
    }
  } catch (error) {
    console.log("error in creating admin: ", error);
  }
};

if (!MONGO_URL) {
  console.error(" MONGO_URL not found in .env");
  process.exit(1);
}

(async () => {
  try {
    await mongoose.connect(MONGO_URL, {
      dbName: process.env.MONGO_DB_NAME,
    });
    console.log("Connected to MongoDB");

    await createInitialAdmin();

    console.log("process completed");
  } catch (err) {
    console.log("error", err);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
})();
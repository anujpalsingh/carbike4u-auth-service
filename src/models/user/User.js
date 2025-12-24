import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, default: "" },
  email: {
    type: String,
    // required: true,
    trim: true,
    lowercase: true,
    default: "",
    // unique: true,
  },
  password: { type: String, default: "" },
  phoneNumber: { type: String, required: true, trim: true },
  otp: { type: Number },
  otpExpiry: { type: Date },
  address: {
    city: { type: String, default: "" },
    pinCode: { type: String, default: "" },
  },
  role: {
    type: String,
    enum: ["USER", "DEALER", "ADMIN"],
    default: "USER",
    uppercase: true,
    required: true,
  },
  token: { type: [String], default: [] },
  // tokenVersion:{type:Number,default:0},   // if the user is deleted but he has a token of 7 days expiry then he can still access his account but we have to immediately logout it from all the devices
  isDeleted: { type: Boolean, default: false },
});

const User = mongoose.model("User", userSchema);
export default User;

import express from "express";
import {
  registerDealer,
  loginAdminDealer,
  sendOtp,
  verifyOtp,
  logout,
  forgotPassword,
  resetPassword,
  getUsers,
  getUsersWithId,
  deleteUser,
} from "../controllers/userController.js";

const router = express.Router();
import { verifyUser } from "../middleware/verifyUser.js";
import {requestLimiter} from '../middleware/requestLimiter.js';

router.post("/register", registerDealer);
router.post("/login",requestLimiter, loginAdminDealer);
router.post("/logout", verifyUser, logout);
// router.post('/refresh-token',);

// verify api
// router.post('/verify-token',);
// router.post('/verify-email/:token);
router.post("/send-otp",requestLimiter, sendOtp);
router.post("/verify-otp", verifyOtp);

// password management
router.post("/forgot-password",requestLimiter, forgotPassword); // ask for dealer and admin only or what!
router.post("/reset-password", resetPassword);

router.get("/get-users",getUsers);
router.get("/get-user/:userId",getUsersWithId);
router.delete('/delete-user/:userId',deleteUser);

export default router;

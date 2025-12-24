import User from "../models/user/User.js";
import {
  handleResponse,
  comparePassword,
  generateJwtToken,
} from "../utils/helper.js";
import {
  ROLES,
  allowedRoles,
  DEALERSHIP_TYPE,
  VEHICLE_TYPE,
} from "../../constant.js";
import bcrypt from "bcrypt";
import { createDealerInfo } from "../events/publish/publisher.js";
import { sendOtpEmail } from "../utils/sendEmail.js";
import mongoose from "mongoose";

export const registerDealer = async (req, res) => {
  try {
    let {
      name,
      phoneNumber,
      address = {},
      dealershipType,
      vehicleType = [],
    } = req.body;

    if (
      !name || 
      !phoneNumber || 
      !dealershipType || 
      !vehicleType.length ||
      !address.city
    ) {
      return handleResponse(res, 400, "required fields are empty!", false);
    };

      name = name.trim();
      phoneNumber = phoneNumber.trim()

    if (!dealershipType || !DEALERSHIP_TYPE.includes(dealershipType)) {
      return handleResponse(
        res,
        400,
        "Please provide a valid dealerShip type!",
        false
      );
    }

    if (
      !vehicleType ||
      !Array.isArray(vehicleType) ||
      vehicleType.length === 0
    ) {
      return handleResponse(
        res,
        400,
        "vehicleType must contain at least one value (car or bike)",
        false
      );
    }

    const isValid = vehicleType.every((type) => VEHICLE_TYPE?.includes(type));

    if (!isValid) {
      return handleResponse(
        res,
        400,
        "vehicleType must contain only 'car' or 'bike'",
        false
      );
    }

    const existingDealer = await User.findOne({ phoneNumber: phoneNumber,isDeleted:false });

    if (existingDealer) {
      return handleResponse(res, 400, "Dealer already existed!", false);
    };

    const dealerData = await User.create({
      name,
      phoneNumber,
      address,
      role: ROLES.DEALER,
    });

    const dealerDataObj = dealerData.toObject();
    dealerDataObj.dealershipType = dealershipType;
    dealerDataObj.vehicleType = vehicleType;
    await createDealerInfo(dealerDataObj);

    delete dealerDataObj.__v;
    delete dealerDataObj.isDeleted;
    delete dealerDataObj.otp;
    delete dealerDataObj.token;
    delete dealerDataObj.password;
    
    return handleResponse(res, 200, "Dealer register successfully.", true, {
      data: dealerData,
    });
  } catch (err) {
    console.log("Error while registering dealer!", err);
    return handleResponse(res, 500, "Internal Server Error!", false);
  }
};

export const loginAdminDealer = async (req, res) => {
  console.log("login hit");
  try {
    const { password } = req.body;

    let { role, emailOrPhone } = req.body;

    if (!emailOrPhone || !role || !password) {
      return handleResponse(res, 400, "Please fill all fields", false);
    }
    emailOrPhone = emailOrPhone.toLowerCase();
    role = role.toUpperCase();

    if (!allowedRoles.includes(role)) {
      return handleResponse(
        res,
        400,
        "You are not allowed to login, try login with otp!",
        false
      );
    }

    const modifiedEmailOrPhone = emailOrPhone?.trim()?.toLowerCase();

    const authenticatedPerson = await User.findOne(
      {
        $or: [{ phoneNumber: modifiedEmailOrPhone }, { email: modifiedEmailOrPhone }],
        role: role.toLowerCase(),
        isDeleted: false,
      },
      {
        otp: 0,
        city: 0,
        defaultAddress: 0,
        isDeleted: 0,
        __v: 0,
        updatedAt: 0,
        createdAt: 0,
      }
    );
    console.log("authenticatedPerson -> ",authenticatedPerson);

    if (!authenticatedPerson) {
      return handleResponse(res, 404, "User not found", false);
    }

    const isPasswordValid = await comparePassword(
      password,
      authenticatedPerson.password
    );

    if (!isPasswordValid) {
      return handleResponse(res, 400, "Wrong Credentials", false);
    }
    const token = generateJwtToken({
      _id: authenticatedPerson._id,
      phoneNumber: authenticatedPerson.phoneNumber,
      role: authenticatedPerson.role,
    });

    if (!Array.isArray(authenticatedPerson.token)) {
      authenticatedPerson.token = [];
    }

    authenticatedPerson.token.push(token);

    await authenticatedPerson.save();

    delete authenticatedPerson._doc.password;
    delete authenticatedPerson._doc.token;
    delete authenticatedPerson._doc.updatedAt;

    return handleResponse(res, 200, "Login Successful", true, {
      data: { user: authenticatedPerson, token: token },
    });
  } catch (error) {
    console.log("error", error);
    return handleResponse(res, 500, "Login failed, please try again!");
  }
};

export const sendOtp = async (req, res) => {
  try {
    const { phoneNumber } = req.body;

    if (!phoneNumber) {
      return handleResponse(res, 400, "Phone number is required!", false);
    }

    const otp = 1234;

    const existingUser = await User.findOne({
      phoneNumber: phoneNumber,
      role: ROLES.USER,
    });

    if (existingUser) {
      // TODO: send otp to the existing user
      existingUser.otp = otp;
      await existingUser.save();

      return handleResponse(res, 200, "OTP sent successfully", true, {
        data: { existingUser: true },
      });
    } else {
      const user = await User.create({
        phoneNumber: phoneNumber,
        otp: otp, // have to send this otp to mail
        role: ROLES.USER,
      });
      // TODO: send otp to the new user
      return handleResponse(res, 200, "otp sent successfully", true, {
        data: { existingUser: false },
      });
    }
  } catch (error) {
    console.log("error", error);
    return handleResponse(
      res,
      500,
      "Failed to send otp, please try again later"
    );
  }
};

export const verifyOtp = async (req, res) => {
  try {
    const { otp, phoneNumber, fullName } = req.body;

    if (!otp || !phoneNumber) {
      return handleResponse(
        res,
        400,
        "otp and phone number are required!",
        false
      );
    }

    const user = await User.findOne({
      phoneNumber: phoneNumber,
      role: ROLES.USER,
    });

    if (!user) {
      return handleResponse(res, 404, "user not found!", false);
    }

    if (!user.name && !fullName) {
      return handleResponse(res, 400, "Full name is required!", false);
    }

    if (fullName) {
      user.name = fullName;
    }

    //  TODO: check for otp expiration as well
    if (!user.otp) {
      return handleResponse(
        res,
        400,
        "otp doesn't exist for the user or otp is expired",
        false
      );
    }

    if (Number(otp) !== user.otp) {
      return handleResponse(res, 400, "Invalid otp", false);
    }

    const token = generateJwtToken({
      _id: user._id,
      phoneNumber: phoneNumber,
      role: ROLES.USER,
    });

    if (!Array.isArray(user.token)) {
      user.token = [];
    }

    user.token.push(token);
    user.otp = null;
    // you can use otp expiry logic also ->
    // if (user.otpExpiry && user.otpExpiry < Date.now()) {
    //   return handleResponse(res, 400, "OTP expired!", false);
    // }

    await user.save();

    return handleResponse(res, 200, "User login successful!", true, {
      data: { user: user, token: token },
    });
  } catch (error) {
    console.log("error", error);
    return handleResponse(res, 500);
  }
};

export const logout = async (req, res) => {
  try {
    const userId = req.user._id;
    const currentToken = req.user.token;
    await User.findByIdAndUpdate(userId, {
      $pull: { tokens: currentToken },
    });
    return handleResponse(res, 200, "User logout successfully!", true);
  } catch (err) {
    console.log("Error while logout user! ", err);
    handleResponse(res, 500, "Internal Server Error! ", false);
  }
};

export const forgotPassword = async (req, res) => {
  try {
    let { email } = req.body;
    if (!email) {
      return handleResponse(res, 400, "Please provide email!", false);
    }
    email = email.toLowerCase();
    const userData = await User.findOne({ email: email });
    if (!userData) {
      return handleResponse(res, 404, "User not found!", false);
    }
    // send otp to nodemailer
    const otp = 1234;
    userData.otp = otp;
    userData.otpExpiry = Date.now() + 5 * 60 * 1000;
    await userData.save();
    await sendOtpEmail({
      to: email,
      subject: "Password Reset OTP",
      html: `<h1>Your OTP is ${otp}</h1>`,
    });
    return handleResponse(res, 200, "Otp sent successfully.", true);
  } catch (err) {
    console.log("Error in forgotPassword!", err);
    return handleResponse(res, 500, "Internal Server Error!", false);
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { otp, email, newPassword } = req.body;

    if (!email) {
      return handleResponse(res, 400, "Please provide email!", false);
    }
    const userEmail = email.toLowerCase();

    const userData = await User.findOne({ email: userEmail });
    if (!userData) {
      return handleResponse(res, 404, "User details not found!", false);
    }
    if (Number(otp) !== userData.otp) {
      return handleResponse(res, 400, "Invalid Otp!", false);
    }
    if (userData.otpExpiry && userData.otpExpiry < Date.now()) {
      return handleResponse(res, 400, "OTP expired!", false);
    }

    userData.otp = null;
    userData.otpExpiry = null;
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    userData.password = hashedPassword;
    await userData.save();
    return handleResponse(res, 200, "New password set successfully!", true);
  } catch (err) {
    console.log("Error while resetPassword!", err);
    return handleResponse(res, 500, "Internal Server Error!", false);
  }
};

export const getUsers = async (req, res) => {
  try {
    const userData = await User.aggregate([
      {
        $match: {
          role: { $in: ["USER", "DEALER"] },
        },
      },
    ]);
    return handleResponse(res, 200, "successFully fetched userData.", true, {
      data: userData,
    });
  } catch (err) {
    console.log("Error while getting Users!", err);
    return handleResponse(res, 500, "Internal Server Error!", false);
  }
};

export const getUsersWithId = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return handleResponse(res, 400, "Please provide a valid userId!", false);
    }
    const user = await User.findById(userId);
    return handleResponse(res, 200, "successFully fetched userData.", true, {
      data: user,
    });
  } catch (err) {
    console.log("Error while getting user with id!", err);
    return handleResponse(res, 500, "Internal Server Error!", false);
  }
};

export const deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return handleResponse(res, 400, "Please provide a valid userId!", false);
    }
    const deletedUser = await User.findByIdAndUpdate(
      { userId },
      { $set: { isDeleted: true } }
    );
    if (!deletedUser) {
      return handleResponse(res, 404, "user not found!", false);
    }
  } catch (err) {
    console.log("Error while deleting User!", err);
    return handleResponse(res, 500, "Internal Server Error!", false);
  }
};

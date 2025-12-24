import jwt from "jsonwebtoken";
import { handleResponse } from "../utils/helper.js";
import User from "../models/user/User.js";

export const verifyUser = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return handleResponse(res, 401, "Unauthorized!", false);
    }
    const token = authHeader.split(" ")[1];

    const decoded = await jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded._id;
    const userData = await User.findById(userId);
    if (!userData) {
      return handleResponse(res, 404, "User Not Found!", false);
    }
    if (!userData.token.includes(token)) {
      return handleResponse(res, 401, "Unauthorized!", false);
    }
    req.user = decoded;
    req.user.token = token;
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      // if the token expired we get this error from the verify method.
      const token = req.headers.authorization?.split(" ")[1];
      const decoded = jwt.decode(token);

      if (decoded?._id) {
        await User.findByIdAndUpdate(decoded._id, {
          $pull: { token: token },
        });
      }

      return handleResponse(
        res,
        401,
        "Token expired, please login again!",
        false
      );
    }
    console.log("Error while verifying User! ", err);
    return handleResponse(res, 500, "Internal Server Error!", false);
  }
};

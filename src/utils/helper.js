import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

export const handleServerErrors = (res, msg = "Internal Server Error") => {
  res.status(500).json({ message: msg, success: false });
};

export const handleResponse = (res, status, msg, success, payload = {}) => {
  if (status === 500) {
    return handleServerErrors(res, msg);
  }

  if (payload?.data) {
    return res
      .status(status)
      .json({ message: msg, success, data: payload.data });
  } else {
    return res.status(status).json({ message: msg, success });
  }
};

export const comparePassword = async (password, hashedPassword) => {
  if (!hashedPassword || !password) return false;
  return await bcrypt.compare(password, hashedPassword);
};

export const generateJwtToken = (payload, expiration = "10h") => {
  const token = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: expiration,
  });
  return token;
};

export const hashPassword = async (password) => {
  return await bcrypt.hash(password,10);
}
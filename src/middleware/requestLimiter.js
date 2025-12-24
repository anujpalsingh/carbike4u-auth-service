import rateLimit from 'express-rate-limit';

export const requestLimiter = rateLimit({
  windowMs: 60 * 1000, 
  max: 3, 
  message: {
    success: false,
    message: "Too many requests, try again later."
  }
});

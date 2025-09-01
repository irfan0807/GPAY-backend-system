import rateLimit from 'express-rate-limit';
import { config } from '../config';

export const createRateLimiter = (windowMs?: number, max?: number) => {
  return rateLimit({
    windowMs: windowMs || config.service.rateLimiting.windowMs,
    max: max || config.service.rateLimiting.max,
    message: {
      error: 'Too many requests from this IP, please try again later.',
    },
    standardHeaders: true,
    legacyHeaders: false,
  });
};

export const authRateLimiter = createRateLimiter(15 * 60 * 1000, 5); // 5 requests per 15 minutes
export const paymentRateLimiter = createRateLimiter(60 * 1000, 10); // 10 requests per minute
export const generalRateLimiter = createRateLimiter(); // Default configuration
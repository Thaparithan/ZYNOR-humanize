import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

function createLimiter({ windowMs, max, message }) {
  return rateLimit({
    windowMs,
    max: env.isTest ? 10000 : max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { code: 'RATE_LIMITED', message },
  });
}

export const globalLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 600,
  message: 'Too many requests from this IP. Please slow down and try again shortly.',
});

export const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many authentication attempts. Please wait 15 minutes before trying again.',
});

export const adminAuthLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Admin authentication rate limit exceeded. This attempt has been logged.',
});

export const humanizeLimiter = createLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message: 'Request rate limit reached for Humanizer Studio. Please pause briefly.',
});

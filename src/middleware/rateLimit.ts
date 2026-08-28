import rateLimit from "express-rate-limit";

const FIFTEEN_MINUTES = 15 * 60 * 1000;

/** Applied to every request — blunt abuse protection. */
export const globalLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many requests. Please try again later." },
});

/** Tighter budget on sign-in so the admin password can't be brute forced. */
export const loginLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many sign-in attempts. Please try again in 15 minutes." },
});

/** Uploads are expensive (Cloudinary round trip + base64 payload). */
export const uploadLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many uploads. Please try again later." },
});

/**
 * The contact form is the only unauthenticated write in the API, so it gets the
 * tightest budget: 5 submissions per IP per 15 minutes. Successful submissions
 * count too — otherwise a bot could post unlimited valid messages.
 */
export const contactLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    message: "You have sent several messages already. Please try again in 15 minutes.",
  },
});

import rateLimit, { ipKeyGenerator } from "express-rate-limit";

export const generalLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 100,
  standardHeaders: true, // sends RateLimit-* headers so clients can see their quota
  legacyHeaders: false,
  message: { message: "Too many requests, please slow down." },
});

export const inviteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id ?? ipKeyGenerator(req.ip ?? ""),
  message: { message: "Too many invite attempts. Try again later." },
});

export const exportLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id ?? ipKeyGenerator(req.ip ?? ""),
  message: { message: "Too many export requests. Try again later." },
});

export const createDocumentLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id ?? ipKeyGenerator(req.ip ?? ""),
  message: {
    message: "Too many documents created too quickly. Try again shortly.",
  },
});

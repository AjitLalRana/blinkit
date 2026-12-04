import UserModel from "../models/user.model.js";

const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function sanitizeValue(value) {
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value && typeof value === "object" && !(value instanceof Date)) {
    const cleaned = {};
    for (const [key, val] of Object.entries(value)) {
      if (DANGEROUS_KEYS.has(key) || key.startsWith("$") || key.includes(".")) {
        continue;
      }
      cleaned[key] = sanitizeValue(val);
    }
    return cleaned;
  }
  return value;
}

function sanitizeObjectInPlace(target) {
  if (!target || typeof target !== "object") return;
  for (const key of Object.keys(target)) {
    if (DANGEROUS_KEYS.has(key) || key.startsWith("$") || key.includes(".")) {
      delete target[key];
    } else {
      target[key] = sanitizeValue(target[key]);
    }
  }
}

export const sanitizeRequest = (req, _res, next) => {
  if (req.body && typeof req.body === "object") {
    req.body = sanitizeValue(req.body);
  }
  if (req.params && typeof req.params === "object") {
    sanitizeObjectInPlace(req.params);
  }
  if (req.query && typeof req.query === "object") {
    sanitizeObjectInPlace(req.query);
  }
  next();
};

export const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 60,
  message = "Too many requests. Please try again later.",
} = {}) => {
  const hits = new Map();

  return (req, res, next) => {
    const now = Date.now();
    const clientIp =
      req.ip || req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown";
    const key = `${clientIp}:${req.baseUrl}${req.path}`;
    const entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      res.setHeader("X-RateLimit-Remaining", String(Math.max(0, max - 1)));
      return next();
    }

    entry.count += 1;
    const remaining = Math.max(0, max - entry.count);
    res.setHeader("X-RateLimit-Remaining", String(remaining));

    if (entry.count > max) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        message,
        error: true,
        success: false,
      });
    }

    // Periodically prune expired buckets to keep memory bounded
    if (hits.size > 5000) {
      for (const [k, v] of hits.entries()) {
        if (v.resetAt <= now) hits.delete(k);
      }
    }

    return next();
  };
};

export const adminMiddleware = async (req, res, next) => {
  try {
    if (!req.userId) {
      return res.status(401).json({
        message: "Unauthorized",
        error: true,
        success: false,
      });
    }

    const user = await UserModel.findById(req.userId).select("role status");
    if (!user || user.status !== "Active") {
      return res.status(403).json({
        message: "Account is inactive or unavailable",
        error: true,
        success: false,
      });
    }

    if (user.role !== "ADMIN") {
      return res.status(403).json({
        message: "Admin privileges required",
        error: true,
        success: false,
      });
    }

    req.userRole = user.role;
    return next();
  } catch {
    return res.status(500).json({
      message: "Authorization check failed",
      error: true,
      success: false,
    });
  }
};

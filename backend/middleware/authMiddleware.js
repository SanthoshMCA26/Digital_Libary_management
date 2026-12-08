const jwt = require("jsonwebtoken");
const User = require("../models/User");
const env = require("../config/env");
const { AppError, asyncHandler } = require("./errorHandler");

/**
 * Verify JWT from Authorization Bearer header or HttpOnly cookie.
 */
const protect = asyncHandler(async (req, res, next) => {
  let token = "";
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.slice(7).trim();
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    throw new AppError("Authentication required. Please log in.", 401);
  }

  const decoded = jwt.verify(token, env.jwtSecret);
  const user = await User.findById(decoded.id).select("-password");
  if (!user) {
    throw new AppError("Authenticated user no longer exists.", 401);
  }

  req.user = user;
  next();
});

/**
 * Enforce role-based authorization (e.g., authorize("admin")).
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError("Authentication required.", 401));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError("You do not have permission to perform this action.", 403));
    }
    return next();
  };
}

module.exports = { protect, authorize };

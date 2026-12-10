const jwt = require("jsonwebtoken");
const { env } = require("../config/env");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");

const verifyToken = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AppError("Authentication token is required", 401, {
      errorCode: "UNAUTHORIZED",
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError("Authentication token is required", 401, {
      errorCode: "UNAUTHORIZED",
    });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    const message =
      err.name === "TokenExpiredError"
        ? "Session expired, please login again"
        : "Invalid authentication token";
    throw new AppError(message, 401, { errorCode: "INVALID_TOKEN" });
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new AppError("User account no longer exists", 401, {
      errorCode: "UNAUTHORIZED",
    });
  }
  if (!user.isActive) {
    throw new AppError("User account is deactivated", 403, {
      errorCode: "ACCOUNT_DISABLED",
    });
  }

  req.user = user;
  next();
});

module.exports = verifyToken;

const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { env } = require("../config/env");
const AppError = require("../utils/AppError");

async function login({ email, password }) {
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user) {
    throw new AppError("Invalid email or password", 401, {
      errorCode: "INVALID_CREDENTIALS",
    });
  }

  if (!user.isActive) {
    throw new AppError("Account is deactivated. Please contact an administrator.", 403, {
      errorCode: "ACCOUNT_DISABLED",
    });
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError("Invalid email or password", 401, {
      errorCode: "INVALID_CREDENTIALS",
    });
  }

  const token = jwt.sign(
    { id: user._id.toString(), role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

  return {
    accessToken: token,
    user: user.toJSON(),
  };
}

module.exports = { login };

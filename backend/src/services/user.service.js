const bcrypt = require("bcrypt");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const { escapeRegex, buildPaginationMeta } = require("../utils/queryHelper");

const SALT_ROUNDS = 10;

async function listUsers({ page = 1, limit = 10, search = "" }) {
  const filter = {};
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta(page, limit, total),
  };
}

async function createUser({ name, email, password, role }) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError("Email is already registered", 409, {
      errorCode: "EMAIL_EXISTS",
    });
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ name, email, passwordHash, role });
  return user.toJSON();
}

async function updateUserStatus(targetUserId, isActive, currentUserId) {
  if (targetUserId === String(currentUserId) && !isActive) {
    throw new AppError("You cannot deactivate your own account", 400, {
      errorCode: "SELF_DEACTIVATE",
    });
  }

  const user = await User.findByIdAndUpdate(
    targetUserId,
    { isActive },
    { new: true, runValidators: true }
  );
  if (!user) {
    throw new AppError("User not found", 404, { errorCode: "USER_NOT_FOUND" });
  }
  return user.toJSON();
}

module.exports = {
  listUsers,
  createUser,
  updateUserStatus,
};

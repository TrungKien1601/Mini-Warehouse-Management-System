const userService = require("../services/user.service");
const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/apiResponse");

const listUsers = asyncHandler(async (req, res) => {
  const { items, meta } = await userService.listUsers(req.query);
  return sendSuccess(res, {
    message: "Users fetched",
    data: items,
    meta,
  });
});

const createUser = asyncHandler(async (req, res) => {
  const user = await userService.createUser(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: "User created",
    data: user,
  });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await userService.updateUserStatus(
    req.params.id,
    req.body.isActive,
    req.user._id
  );
  return sendSuccess(res, {
    message: "User status updated",
    data: user,
  });
});

module.exports = { listUsers, createUser, updateUserStatus };

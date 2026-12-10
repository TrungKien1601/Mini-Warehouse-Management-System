const express = require("express");
const userController = require("../controllers/user.controller");
const verifyToken = require("../middlewares/auth");
const authorize = require("../middlewares/rbac");
const validate = require("../middlewares/validate");
const { ROLES } = require("../constants");
const { idParamSchema, paginationQuerySchema } = require("../validators/common.validator");
const {
  createUserBodySchema,
  updateUserStatusBodySchema,
} = require("../validators/user.validator");

const router = express.Router();

router.use(verifyToken, authorize(ROLES.ADMIN));

router.get("/", validate({ query: paginationQuerySchema }), userController.listUsers);
router.post("/", validate({ body: createUserBodySchema }), userController.createUser);
router.patch(
  "/:id/status",
  validate({ params: idParamSchema, body: updateUserStatusBodySchema }),
  userController.updateUserStatus
);

module.exports = router;

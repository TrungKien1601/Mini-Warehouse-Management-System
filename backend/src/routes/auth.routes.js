const express = require("express");
const rateLimit = require("express-rate-limit");
const authController = require("../controllers/auth.controller");
const verifyToken = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const { loginBodySchema } = require("../validators/auth.validator");
const { env } = require("../config/env");

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.nodeEnv === "test" ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts, please try again later",
    errorCode: "RATE_LIMIT_EXCEEDED",
  },
});

router.post(
  "/login",
  loginLimiter,
  validate({ body: loginBodySchema }),
  authController.login
);
router.get("/me", verifyToken, authController.getMe);

module.exports = router;

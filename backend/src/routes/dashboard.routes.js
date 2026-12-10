const express = require("express");
const dashboardController = require("../controllers/dashboard.controller");
const verifyToken = require("../middlewares/auth");

const router = express.Router();

router.get("/summary", verifyToken, dashboardController.getSummary);

module.exports = router;

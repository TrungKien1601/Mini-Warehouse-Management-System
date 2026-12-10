const express = require("express");
const authRoutes = require("./auth.routes");
const userRoutes = require("./user.routes");
const categoryRoutes = require("./category.routes");
const supplierRoutes = require("./supplier.routes");
const productRoutes = require("./product.routes");
const stockRoutes = require("./stock.routes");
const dashboardRoutes = require("./dashboard.routes");
const { sendSuccess } = require("../utils/apiResponse");

const router = express.Router();

router.get("/health", (_req, res) => {
  return sendSuccess(res, {
    message: "Mini WMS API is running",
    data: { status: "ok", timestamp: new Date().toISOString() },
  });
});

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/categories", categoryRoutes);
router.use("/suppliers", supplierRoutes);
router.use("/products", productRoutes);
router.use("/stock", stockRoutes);
router.use("/dashboard", dashboardRoutes);

module.exports = router;

const express = require("express");
const stockController = require("../controllers/stock.controller");
const verifyToken = require("../middlewares/auth");
const authorize = require("../middlewares/rbac");
const validate = require("../middlewares/validate");
const { ROLES } = require("../constants");
const {
  stockOperationBodySchema,
  stockAdjustmentBodySchema,
  listMovementsQuerySchema,
} = require("../validators/stock.validator");

const router = express.Router();

router.use(verifyToken);

router.post(
  "/in",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  validate({ body: stockOperationBodySchema }),
  stockController.stockIn
);
router.post(
  "/out",
  authorize(ROLES.ADMIN, ROLES.STAFF),
  validate({ body: stockOperationBodySchema }),
  stockController.stockOut
);
router.post(
  "/adjust",
  authorize(ROLES.ADMIN),
  validate({ body: stockAdjustmentBodySchema }),
  stockController.adjustStock
);
router.get(
  "/movements",
  validate({ query: listMovementsQuerySchema }),
  stockController.listMovements
);
router.get(
  "/movements/export",
  validate({ query: listMovementsQuerySchema }),
  stockController.exportMovements
);

module.exports = router;

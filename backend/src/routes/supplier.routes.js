const express = require("express");
const supplierController = require("../controllers/supplier.controller");
const verifyToken = require("../middlewares/auth");
const authorize = require("../middlewares/rbac");
const validate = require("../middlewares/validate");
const { ROLES } = require("../constants");
const { idParamSchema, paginationQuerySchema } = require("../validators/common.validator");
const {
  createSupplierBodySchema,
  updateSupplierBodySchema,
} = require("../validators/supplier.validator");

const router = express.Router();

router.use(verifyToken);

router.get(
  "/",
  validate({ query: paginationQuerySchema }),
  supplierController.listSuppliers
);
router.post(
  "/",
  authorize(ROLES.ADMIN),
  validate({ body: createSupplierBodySchema }),
  supplierController.createSupplier
);
router.put(
  "/:id",
  authorize(ROLES.ADMIN),
  validate({ params: idParamSchema, body: updateSupplierBodySchema }),
  supplierController.updateSupplier
);
router.delete(
  "/:id",
  authorize(ROLES.ADMIN),
  validate({ params: idParamSchema }),
  supplierController.deleteSupplier
);

module.exports = router;

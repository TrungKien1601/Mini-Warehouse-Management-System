const express = require("express");
const productController = require("../controllers/product.controller");
const verifyToken = require("../middlewares/auth");
const authorize = require("../middlewares/rbac");
const validate = require("../middlewares/validate");
const { uploadImage } = require("../middlewares/upload");
const { ROLES } = require("../constants");
const { idParamSchema } = require("../validators/common.validator");
const {
  createProductBodySchema,
  updateProductBodySchema,
  listProductsQuerySchema,
} = require("../validators/product.validator");

const router = express.Router();

router.use(verifyToken);

router.get(
  "/",
  validate({ query: listProductsQuerySchema }),
  productController.listProducts
);
router.get(
  "/:id",
  validate({ params: idParamSchema }),
  productController.getProduct
);
router.post(
  "/",
  authorize(ROLES.ADMIN),
  uploadImage.single("image"),
  validate({ body: createProductBodySchema }),
  productController.createProduct
);
router.put(
  "/:id",
  authorize(ROLES.ADMIN),
  validate({ params: idParamSchema }),
  uploadImage.single("image"),
  validate({ body: updateProductBodySchema }),
  productController.updateProduct
);
router.delete(
  "/:id",
  authorize(ROLES.ADMIN),
  validate({ params: idParamSchema }),
  productController.deleteProduct
);

module.exports = router;

const express = require("express");
const categoryController = require("../controllers/category.controller");
const verifyToken = require("../middlewares/auth");
const authorize = require("../middlewares/rbac");
const validate = require("../middlewares/validate");
const { ROLES } = require("../constants");
const { idParamSchema, paginationQuerySchema } = require("../validators/common.validator");
const {
  createCategoryBodySchema,
  updateCategoryBodySchema,
} = require("../validators/category.validator");

const router = express.Router();

router.use(verifyToken);

router.get(
  "/",
  validate({ query: paginationQuerySchema }),
  categoryController.listCategories
);
router.post(
  "/",
  authorize(ROLES.ADMIN),
  validate({ body: createCategoryBodySchema }),
  categoryController.createCategory
);
router.put(
  "/:id",
  authorize(ROLES.ADMIN),
  validate({ params: idParamSchema, body: updateCategoryBodySchema }),
  categoryController.updateCategory
);
router.delete(
  "/:id",
  authorize(ROLES.ADMIN),
  validate({ params: idParamSchema }),
  categoryController.deleteCategory
);

module.exports = router;

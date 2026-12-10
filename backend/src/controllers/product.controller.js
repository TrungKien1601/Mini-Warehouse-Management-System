const productService = require("../services/product.service");
const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/apiResponse");

const listProducts = asyncHandler(async (req, res) => {
  const { items, meta } = await productService.listProducts(req.query);
  return sendSuccess(res, {
    message: "Products fetched",
    data: items,
    meta,
  });
});

const getProduct = asyncHandler(async (req, res) => {
  const data = await productService.getProductById(req.params.id);
  return sendSuccess(res, {
    message: "Product fetched",
    data,
  });
});

const createProduct = asyncHandler(async (req, res) => {
  const product = await productService.createProduct(
    req.body,
    req.user._id,
    req.file
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: "Product created",
    data: product,
  });
});

const updateProduct = asyncHandler(async (req, res) => {
  const product = await productService.updateProduct(
    req.params.id,
    req.body,
    req.file
  );
  return sendSuccess(res, {
    message: "Product updated",
    data: product,
  });
});

const deleteProduct = asyncHandler(async (req, res) => {
  await productService.softDeleteProduct(req.params.id);
  return sendSuccess(res, {
    message: "Product deleted",
    data: null,
  });
});

module.exports = {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
};

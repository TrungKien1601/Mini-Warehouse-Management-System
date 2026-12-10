const productService = require("../services/product.service");
const AppError = require("../utils/AppError");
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

const importCsv = asyncHandler(async (req, res) => {
  if (!req.file || !req.file.buffer) {
    throw new AppError("CSV file is required", 400, { errorCode: "FILE_REQUIRED" });
  }
  const result = await productService.importProductsFromCsv(
    req.file.buffer,
    req.user._id
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: `Imported ${result.importedCount} product(s)`,
    data: result,
  });
});

const downloadCsvTemplate = asyncHandler(async (_req, res) => {
  const csv = productService.getImportCsvTemplate();
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="mini-wms-products-template.csv"'
  );
  return res.status(200).send(csv);
});

module.exports = {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  importCsv,
  downloadCsvTemplate,
};

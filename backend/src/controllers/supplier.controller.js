const supplierService = require("../services/supplier.service");
const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/apiResponse");

const listSuppliers = asyncHandler(async (req, res) => {
  const { items, meta } = await supplierService.listSuppliers(req.query);
  return sendSuccess(res, {
    message: "Suppliers fetched",
    data: items,
    meta,
  });
});

const createSupplier = asyncHandler(async (req, res) => {
  const supplier = await supplierService.createSupplier(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: "Supplier created",
    data: supplier,
  });
});

const updateSupplier = asyncHandler(async (req, res) => {
  const supplier = await supplierService.updateSupplier(req.params.id, req.body);
  return sendSuccess(res, {
    message: "Supplier updated",
    data: supplier,
  });
});

const deleteSupplier = asyncHandler(async (req, res) => {
  await supplierService.deleteSupplier(req.params.id);
  return sendSuccess(res, {
    message: "Supplier deleted",
    data: null,
  });
});

module.exports = {
  listSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
};

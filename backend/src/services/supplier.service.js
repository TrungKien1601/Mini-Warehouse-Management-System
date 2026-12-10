const Supplier = require("../models/Supplier");
const Product = require("../models/Product");
const AppError = require("../utils/AppError");
const { escapeRegex, buildPaginationMeta } = require("../utils/queryHelper");

async function listSuppliers({ page = 1, limit = 50, search = "" }) {
  const filter = {};
  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Supplier.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
    Supplier.countDocuments(filter),
  ]);

  return { items, meta: buildPaginationMeta(page, limit, total) };
}

async function createSupplier(payload) {
  return Supplier.create(payload);
}

async function updateSupplier(id, payload) {
  const supplier = await Supplier.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
  if (!supplier) {
    throw new AppError("Supplier not found", 404, { errorCode: "SUPPLIER_NOT_FOUND" });
  }
  return supplier;
}

async function deleteSupplier(id) {
  const inUseCount = await Product.countDocuments({ supplierId: id, isDeleted: false });
  if (inUseCount > 0) {
    throw new AppError(
      `Cannot delete supplier linked to ${inUseCount} active product(s)`,
      409,
      { errorCode: "SUPPLIER_IN_USE" }
    );
  }

  const deleted = await Supplier.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError("Supplier not found", 404, { errorCode: "SUPPLIER_NOT_FOUND" });
  }
  return deleted;
}

module.exports = {
  listSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
};

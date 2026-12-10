const Category = require("../models/Category");
const Product = require("../models/Product");
const AppError = require("../utils/AppError");
const { escapeRegex, buildPaginationMeta } = require("../utils/queryHelper");

async function listCategories({ page = 1, limit = 50, search = "" }) {
  const filter = {};
  if (search) {
    filter.name = new RegExp(escapeRegex(search), "i");
  }

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Category.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
    Category.countDocuments(filter),
  ]);

  return { items, meta: buildPaginationMeta(page, limit, total) };
}

async function createCategory(payload) {
  return Category.create(payload);
}

async function updateCategory(id, payload) {
  const category = await Category.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
  if (!category) {
    throw new AppError("Category not found", 404, { errorCode: "CATEGORY_NOT_FOUND" });
  }
  return category;
}

async function deleteCategory(id) {
  const inUseCount = await Product.countDocuments({ categoryId: id, isDeleted: false });
  if (inUseCount > 0) {
    throw new AppError(
      `Cannot delete category linked to ${inUseCount} active product(s)`,
      409,
      { errorCode: "CATEGORY_IN_USE" }
    );
  }

  const deleted = await Category.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError("Category not found", 404, { errorCode: "CATEGORY_NOT_FOUND" });
  }
  return deleted;
}

module.exports = {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};

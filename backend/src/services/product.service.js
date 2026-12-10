const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const Product = require("../models/Product");
const Category = require("../models/Category");
const Supplier = require("../models/Supplier");
const StockMovement = require("../models/StockMovement");
const { MOVEMENT_TYPES } = require("../constants");
const { UPLOAD_DIR } = require("../middlewares/upload");
const AppError = require("../utils/AppError");
const { escapeRegex, buildPaginationMeta } = require("../utils/queryHelper");

function removeLocalImage(imageUrl) {
  if (!imageUrl || !imageUrl.startsWith("/images/")) return;
  const filename = path.basename(imageUrl);
  const fullPath = path.join(UPLOAD_DIR, filename);
  fs.unlink(fullPath, () => {});
}

async function ensureReferencesExist({ categoryId, supplierId }) {
  if (categoryId) {
    const categoryExists = await Category.exists({ _id: categoryId });
    if (!categoryExists) {
      throw new AppError("Selected category does not exist", 404, {
        errorCode: "CATEGORY_NOT_FOUND",
      });
    }
  }
  if (supplierId) {
    const supplierExists = await Supplier.exists({ _id: supplierId });
    if (!supplierExists) {
      throw new AppError("Selected supplier does not exist", 404, {
        errorCode: "SUPPLIER_NOT_FOUND",
      });
    }
  }
}

function buildSortOption(sortParam = "-createdAt") {
  const isDesc = sortParam.startsWith("-");
  const field = isDesc ? sortParam.slice(1) : sortParam;
  return { [field]: isDesc ? -1 : 1 };
}

async function listProducts({
  page = 1,
  limit = 10,
  search = "",
  categoryId,
  supplierId,
  lowStock,
  sort = "-createdAt",
}) {
  const filter = { isDeleted: false };

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: regex }, { sku: regex }];
  }
  if (categoryId) {
    filter.categoryId = categoryId;
  }
  if (supplierId) {
    filter.supplierId = supplierId;
  }
  if (lowStock) {
    filter.$expr = { $lte: ["$quantity", "$minStock"] };
  }

  const skip = (page - 1) * limit;
  const sortObj = buildSortOption(sort);

  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate("categoryId", "name")
      .populate("supplierId", "name")
      .sort(sortObj)
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta(page, limit, total),
  };
}

async function getProductById(id) {
  const product = await Product.findOne({ _id: id, isDeleted: false })
    .populate("categoryId", "name")
    .populate("supplierId", "name phone email")
    .populate("createdBy", "name email");

  if (!product) {
    throw new AppError("Product not found", 404, { errorCode: "PRODUCT_NOT_FOUND" });
  }

  const recentMovements = await StockMovement.find({ productId: product._id })
    .populate("performedBy", "name email role")
    .sort({ createdAt: -1 })
    .limit(10);

  return { product, recentMovements };
}

async function createProduct(payload, userId, file) {
  const imageUrl = file ? `/images/${file.filename}` : "";
  try {
    await ensureReferencesExist({
      categoryId: payload.categoryId,
      supplierId: payload.supplierId,
    });

    const product = await Product.create({
      ...payload,
      imageUrl,
      createdBy: userId,
    });

    if (product.quantity > 0) {
      const referenceCode = `STK-INIT-${Date.now()}-${crypto
        .randomBytes(2)
        .toString("hex")
        .toUpperCase()}`;
      await StockMovement.create({
        productId: product._id,
        type: MOVEMENT_TYPES.IN,
        quantity: product.quantity,
        beforeQty: 0,
        afterQty: product.quantity,
        referenceCode,
        note: "Initial stock upon SKU creation",
        performedBy: userId,
      });
    }

    return Product.findById(product._id)
      .populate("categoryId", "name")
      .populate("supplierId", "name");
  } catch (err) {
    if (imageUrl) removeLocalImage(imageUrl);
    throw err;
  }
}

async function updateProduct(id, payload, file) {
  const newImageUrl = file ? `/images/${file.filename}` : undefined;
  try {
    const existing = await Product.findOne({ _id: id, isDeleted: false });
    if (!existing) {
      throw new AppError("Product not found", 404, { errorCode: "PRODUCT_NOT_FOUND" });
    }

    await ensureReferencesExist({
      categoryId: payload.categoryId,
      supplierId: payload.supplierId,
    });

    const updateData = { ...payload };
    if (newImageUrl) {
      updateData.imageUrl = newImageUrl;
    }

    const updated = await Product.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    })
      .populate("categoryId", "name")
      .populate("supplierId", "name");

    if (newImageUrl && existing.imageUrl) {
      removeLocalImage(existing.imageUrl);
    }

    return updated;
  } catch (err) {
    if (newImageUrl) removeLocalImage(newImageUrl);
    throw err;
  }
}

async function softDeleteProduct(id) {
  const product = await Product.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { isDeleted: true },
    { new: true }
  );

  if (!product) {
    throw new AppError("Product not found", 404, { errorCode: "PRODUCT_NOT_FOUND" });
  }
  return product;
}

module.exports = {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  softDeleteProduct,
};

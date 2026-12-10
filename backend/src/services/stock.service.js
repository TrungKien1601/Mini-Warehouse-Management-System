const crypto = require("crypto");
const Product = require("../models/Product");
const StockMovement = require("../models/StockMovement");
const { MOVEMENT_TYPES } = require("../constants");
const AppError = require("../utils/AppError");
const { escapeRegex, buildPaginationMeta } = require("../utils/queryHelper");
const { buildCsv } = require("../utils/csvExporter");

function generateReferenceCode(type) {
  const stamp = Date.now().toString(36).toUpperCase();
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `STK-${type}-${stamp}-${suffix}`;
}

/**
 * Execute an atomic stock change (IN or OUT) and record an immutable audit log entry.
 * Uses a conditional $gte predicate on stock-out so concurrent requests cannot make stock negative.
 */
async function executeStockMovement({ productId, type, quantity, note = "", userId }) {
  const delta = type === MOVEMENT_TYPES.IN ? quantity : -quantity;
  const query =
    type === MOVEMENT_TYPES.OUT
      ? { _id: productId, isDeleted: false, quantity: { $gte: quantity } }
      : { _id: productId, isDeleted: false };

  const updatedProduct = await Product.findOneAndUpdate(
    query,
    { $inc: { quantity: delta } },
    { new: true }
  );

  if (!updatedProduct) {
    const product = await Product.findOne({ _id: productId, isDeleted: false }).select(
      "quantity name sku"
    );
    if (!product) {
      throw new AppError("Product not found", 404, { errorCode: "PRODUCT_NOT_FOUND" });
    }
    throw new AppError(
      `Insufficient stock for ${product.sku}: available ${product.quantity}, requested ${quantity}`,
      400,
      { errorCode: "INSUFFICIENT_STOCK" }
    );
  }

  const afterQty = updatedProduct.quantity;
  const beforeQty = afterQty - delta;

  const movement = await StockMovement.create({
    productId: updatedProduct._id,
    type,
    quantity,
    beforeQty,
    afterQty,
    referenceCode: generateReferenceCode(type),
    note,
    performedBy: userId,
  });

  const populatedMovement = await StockMovement.findById(movement._id)
    .populate("productId", "sku name unit")
    .populate("performedBy", "name email role");

  return {
    movement: populatedMovement,
    product: updatedProduct,
  };
}

async function buildMovementFilter({ productId, type, fromDate, toDate, search }) {
  const filter = {};
  if (productId) filter.productId = productId;
  if (type) filter.type = type;

  if (fromDate || toDate) {
    filter.createdAt = {};
    if (fromDate) {
      const start = new Date(fromDate);
      if (!Number.isNaN(start.getTime())) filter.createdAt.$gte = start;
    }
    if (toDate) {
      const end = new Date(toDate);
      if (!Number.isNaN(end.getTime())) {
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }
    if (Object.keys(filter.createdAt).length === 0) {
      delete filter.createdAt;
    }
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    const matchedProducts = await Product.find({
      $or: [{ name: regex }, { sku: regex }],
    }).select("_id");
    const productIds = matchedProducts.map((p) => p._id);

    filter.$or = [{ referenceCode: regex }, { note: regex }];
    if (productIds.length > 0) {
      filter.$or.push({ productId: { $in: productIds } });
    }
  }

  return filter;
}

async function listMovements(query) {
  const { page = 1, limit = 10 } = query;
  const filter = await buildMovementFilter(query);
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    StockMovement.find(filter)
      .populate("productId", "sku name unit")
      .populate("performedBy", "name email role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    StockMovement.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta(page, limit, total),
  };
}

async function exportMovementsCsv(query) {
  const filter = await buildMovementFilter(query);
  const items = await StockMovement.find(filter)
    .populate("productId", "sku name unit")
    .populate("performedBy", "name email")
    .sort({ createdAt: -1 })
    .limit(2000);

  const headers = [
    { key: "referenceCode", label: "Reference Code" },
    { key: "type", label: "Type" },
    { key: "sku", label: "SKU" },
    { key: "productName", label: "Product Name" },
    { key: "quantity", label: "Quantity" },
    { key: "beforeQty", label: "Before Qty" },
    { key: "afterQty", label: "After Qty" },
    { key: "performedBy", label: "Performed By" },
    { key: "note", label: "Note" },
    { key: "createdAt", label: "Created At" },
  ];

  const rows = items.map((item) => ({
    referenceCode: item.referenceCode,
    type: item.type,
    sku: item.productId?.sku || "N/A",
    productName: item.productId?.name || "Deleted Product",
    quantity: item.quantity,
    beforeQty: item.beforeQty,
    afterQty: item.afterQty,
    performedBy: item.performedBy?.name || item.performedBy?.email || "N/A",
    note: item.note || "",
    createdAt: new Date(item.createdAt).toISOString(),
  }));

  return buildCsv(headers, rows);
}

module.exports = {
  executeStockMovement,
  listMovements,
  exportMovementsCsv,
};

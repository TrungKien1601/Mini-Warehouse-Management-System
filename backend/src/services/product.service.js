const crypto = require("crypto");
const { z } = require("zod");
const Product = require("../models/Product");
const Category = require("../models/Category");
const Supplier = require("../models/Supplier");
const StockMovement = require("../models/StockMovement");
const { MOVEMENT_TYPES, PRODUCT_UNITS } = require("../constants");
const { persistProductImage, removeStoredImage } = require("./upload.service");
const AppError = require("../utils/AppError");
const { escapeRegex, buildPaginationMeta } = require("../utils/queryHelper");
const { parseCsvRecords } = require("../utils/csvParser");
const { buildCsv } = require("../utils/csvExporter");
const { runInTransaction, withSessionOption } = require("../utils/transactionHelper");

const csvRowSchema = z.object({
  sku: z.string().trim().min(2, "SKU must be >= 2 chars").max(50).toUpperCase(),
  name: z.string().trim().min(2, "Name must be >= 2 chars").max(150),
  categoryName: z.string().trim().min(2, "Category name is required").max(80),
  supplierName: z.string().trim().max(120).optional().default(""),
  unit: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? "pcs" : String(v || "pcs").trim().toLowerCase()),
    z.enum(PRODUCT_UNITS)
  ),
  costPrice: z.coerce.number().min(0, "Cost price must be >= 0"),
  sellingPrice: z.coerce.number().min(0, "Selling price must be >= 0"),
  quantity: z.preprocess(
    (v) => (v === "" || v === undefined ? 0 : v),
    z.coerce.number().int().min(0, "Quantity must be >= 0")
  ),
  minStock: z.preprocess(
    (v) => (v === "" || v === undefined ? 5 : v),
    z.coerce.number().int().min(0, "Min stock must be >= 0")
  ),
  description: z.string().trim().max(500).optional().default(""),
});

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
  if (categoryId) filter.categoryId = categoryId;
  if (supplierId) filter.supplierId = supplierId;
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
  await ensureReferencesExist({
    categoryId: payload.categoryId,
    supplierId: payload.supplierId,
  });

  const imageUrl = file ? await persistProductImage(file) : "";
  try {
    const createdId = await runInTransaction(async (session) => {
      const opts = withSessionOption(session);
      const [product] = await Product.create(
        [{ ...payload, imageUrl, createdBy: userId }],
        opts
      );

      if (product.quantity > 0) {
        const referenceCode = `STK-INIT-${Date.now()}-${crypto
          .randomBytes(2)
          .toString("hex")
          .toUpperCase()}`;
        await StockMovement.create(
          [
            {
              productId: product._id,
              type: MOVEMENT_TYPES.IN,
              quantity: product.quantity,
              beforeQty: 0,
              afterQty: product.quantity,
              referenceCode,
              note: "Initial stock upon SKU creation",
              performedBy: userId,
            },
          ],
          opts
        );
      }
      return product._id;
    });

    return Product.findById(createdId)
      .populate("categoryId", "name")
      .populate("supplierId", "name");
  } catch (err) {
    if (imageUrl) removeStoredImage(imageUrl);
    throw err;
  }
}

async function updateProduct(id, payload, file) {
  const existing = await Product.findOne({ _id: id, isDeleted: false });
  if (!existing) {
    throw new AppError("Product not found", 404, { errorCode: "PRODUCT_NOT_FOUND" });
  }

  await ensureReferencesExist({
    categoryId: payload.categoryId,
    supplierId: payload.supplierId,
  });

  const newImageUrl = file ? await persistProductImage(file) : undefined;
  try {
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
      removeStoredImage(existing.imageUrl);
    }

    return updated;
  } catch (err) {
    if (newImageUrl) removeStoredImage(newImageUrl);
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

async function resolveOrCreateByName(Model, cache, name) {
  const key = name.toLowerCase();
  if (cache.has(key)) return cache.get(key);

  let doc = await Model.findOne({ name: new RegExp(`^${escapeRegex(name)}$`, "i") });
  if (!doc) {
    doc = await Model.create({ name });
  }
  cache.set(key, doc._id);
  return doc._id;
}

async function importProductsFromCsv(csvBuffer, userId) {
  const { rows } = parseCsvRecords(csvBuffer.toString("utf8"));
  if (rows.length === 0) {
    throw new AppError("CSV file has no product rows to import", 400, {
      errorCode: "EMPTY_CSV",
    });
  }
  if (rows.length > 500) {
    throw new AppError("Maximum 500 rows per CSV import", 400, {
      errorCode: "CSV_LIMIT_EXCEEDED",
    });
  }

  const [existingCategories, existingSuppliers, existingProducts] = await Promise.all([
    Category.find().select("_id name"),
    Supplier.find().select("_id name"),
    Product.find().select("sku"),
  ]);

  const categoryCache = new Map(
    existingCategories.map((c) => [c.name.toLowerCase(), c._id])
  );
  const supplierCache = new Map(
    existingSuppliers.map((s) => [s.name.toLowerCase(), s._id])
  );
  const seenSkus = new Set(existingProducts.map((p) => p.sku.toUpperCase()));

  const importedSkus = [];
  const errors = [];

  for (const row of rows) {
    const parsed = csvRowSchema.safeParse(row.data);
    if (!parsed.success) {
      errors.push({
        rowNumber: row.rowNumber,
        sku: row.data.sku || "",
        error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
      });
      continue;
    }

    const item = parsed.data;
    if (seenSkus.has(item.sku)) {
      errors.push({
        rowNumber: row.rowNumber,
        sku: item.sku,
        error: `Duplicate SKU "${item.sku}" already exists`,
      });
      continue;
    }

    try {
      const categoryId = await resolveOrCreateByName(
        Category,
        categoryCache,
        item.categoryName
      );
      const supplierId = item.supplierName
        ? await resolveOrCreateByName(Supplier, supplierCache, item.supplierName)
        : null;

      await runInTransaction(async (session) => {
        const opts = withSessionOption(session);
        const [product] = await Product.create(
          [
            {
              sku: item.sku,
              name: item.name,
              categoryId,
              supplierId,
              unit: item.unit,
              costPrice: item.costPrice,
              sellingPrice: item.sellingPrice,
              quantity: item.quantity,
              minStock: item.minStock,
              description: item.description,
              createdBy: userId,
            },
          ],
          opts
        );

        if (product.quantity > 0) {
          const referenceCode = `STK-CSV-${Date.now()}-${crypto
            .randomBytes(2)
            .toString("hex")
            .toUpperCase()}`;
          await StockMovement.create(
            [
              {
                productId: product._id,
                type: MOVEMENT_TYPES.IN,
                quantity: product.quantity,
                beforeQty: 0,
                afterQty: product.quantity,
                referenceCode,
                note: "Imported via bulk CSV",
                performedBy: userId,
              },
            ],
            opts
          );
        }
      });

      seenSkus.add(item.sku);
      importedSkus.push(item.sku);
    } catch (err) {
      errors.push({
        rowNumber: row.rowNumber,
        sku: item.sku,
        error: err.message || "Failed to import row",
      });
    }
  }

  return {
    importedCount: importedSkus.length,
    failedCount: errors.length,
    importedSkus,
    errors,
  };
}

function getImportCsvTemplate() {
  const headers = [
    { key: "sku", label: "sku" },
    { key: "name", label: "name" },
    { key: "categoryName", label: "categoryName" },
    { key: "supplierName", label: "supplierName" },
    { key: "unit", label: "unit" },
    { key: "costPrice", label: "costPrice" },
    { key: "sellingPrice", label: "sellingPrice" },
    { key: "quantity", label: "quantity" },
    { key: "minStock", label: "minStock" },
    { key: "description", label: "description" },
  ];

  const sampleRows = [
    {
      sku: "ELEC-USB-C01",
      name: "Anker USB-C Hub 7-in-1",
      categoryName: "Electronics",
      supplierName: "Saigon Tech Distribution",
      unit: "pcs",
      costPrice: 650000,
      sellingPrice: 890000,
      quantity: 20,
      minStock: 5,
      description: "Multiport HDMI & PD adapter",
    },
  ];

  return buildCsv(headers, sampleRows);
}

module.exports = {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  softDeleteProduct,
  importProductsFromCsv,
  getImportCsvTemplate,
};

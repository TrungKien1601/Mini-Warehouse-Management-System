const Product = require("../models/Product");
const StockMovement = require("../models/StockMovement");
const Category = require("../models/Category");
const Supplier = require("../models/Supplier");

function getLastNDaysDates(days = 7) {
  const result = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    result.push(d.toISOString().slice(0, 10));
  }
  return result;
}

async function getDashboardSummary() {
  const startDate = new Date();
  startDate.setHours(0, 0, 0, 0);
  startDate.setDate(startDate.getDate() - 6);

  const [
    inventoryStats,
    lowStockProducts,
    movementStats,
    recentMovements,
    totalCategories,
    totalSuppliers,
  ] = await Promise.all([
    Product.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: null,
          totalSkus: { $sum: 1 },
          totalUnits: { $sum: "$quantity" },
          totalCostValue: { $sum: { $multiply: ["$quantity", "$costPrice"] } },
          totalRetailValue: { $sum: { $multiply: ["$quantity", "$sellingPrice"] } },
          lowStockCount: {
            $sum: {
              $cond: [{ $lte: ["$quantity", "$minStock"] }, 1, 0],
            },
          },
          outOfStockCount: {
            $sum: {
              $cond: [{ $eq: ["$quantity", 0] }, 1, 0],
            },
          },
        },
      },
    ]),
    Product.find({
      isDeleted: false,
      $expr: { $lte: ["$quantity", "$minStock"] },
    })
      .populate("categoryId", "name")
      .sort({ quantity: 1 })
      .limit(8),
    StockMovement.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            type: "$type",
          },
          totalQty: { $sum: "$quantity" },
        },
      },
    ]),
    StockMovement.find()
      .populate("productId", "sku name unit")
      .populate("performedBy", "name role")
      .sort({ createdAt: -1 })
      .limit(6),
    Category.countDocuments(),
    Supplier.countDocuments({ isActive: true }),
  ]);

  const stats = inventoryStats[0] || {
    totalSkus: 0,
    totalUnits: 0,
    totalCostValue: 0,
    totalRetailValue: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
  };

  const dailyMap = new Map();
  for (const dateStr of getLastNDaysDates(7)) {
    dailyMap.set(dateStr, { date: dateStr, inQty: 0, outQty: 0 });
  }
  for (const entry of movementStats) {
    const row = dailyMap.get(entry._id.date);
    if (!row) continue;
    if (entry._id.type === "IN") row.inQty = entry.totalQty;
    if (entry._id.type === "OUT") row.outQty = entry.totalQty;
  }

  return {
    kpis: {
      totalSkus: stats.totalSkus,
      totalUnits: stats.totalUnits,
      totalCostValue: stats.totalCostValue,
      totalRetailValue: stats.totalRetailValue,
      lowStockCount: stats.lowStockCount,
      outOfStockCount: stats.outOfStockCount,
      totalCategories,
      totalSuppliers,
    },
    lowStockProducts,
    dailyMovements: Array.from(dailyMap.values()),
    recentMovements,
  };
}

module.exports = { getDashboardSummary };

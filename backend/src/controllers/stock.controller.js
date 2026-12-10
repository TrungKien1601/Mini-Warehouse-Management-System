const stockService = require("../services/stock.service");
const { MOVEMENT_TYPES } = require("../constants");
const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/apiResponse");

function handleStockOperation(type, message) {
  return asyncHandler(async (req, res) => {
    const result = await stockService.executeStockMovement({
      productId: req.body.productId,
      type,
      quantity: req.body.quantity,
      note: req.body.note,
      userId: req.user._id,
    });
    return sendSuccess(res, {
      statusCode: 201,
      message,
      data: result,
    });
  });
}

const stockIn = handleStockOperation(MOVEMENT_TYPES.IN, "Stock-in recorded");
const stockOut = handleStockOperation(MOVEMENT_TYPES.OUT, "Stock-out recorded");

const listMovements = asyncHandler(async (req, res) => {
  const { items, meta } = await stockService.listMovements(req.query);
  return sendSuccess(res, {
    message: "Stock movements fetched",
    data: items,
    meta,
  });
});

const exportMovements = asyncHandler(async (req, res) => {
  const csv = await stockService.exportMovementsCsv(req.query);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="stock-movements-${Date.now()}.csv"`
  );
  return res.status(200).send(csv);
});

module.exports = {
  stockIn,
  stockOut,
  listMovements,
  exportMovements,
};

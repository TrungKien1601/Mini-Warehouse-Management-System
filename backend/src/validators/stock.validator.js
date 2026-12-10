const { z } = require("zod");
const { MOVEMENT_TYPES } = require("../constants");
const { objectIdSchema, paginationQuerySchema } = require("./common.validator");

const optionalObjectId = z.preprocess(
  (val) => (val === "" || val === null || val === undefined ? undefined : val),
  objectIdSchema.optional()
);

const stockOperationBodySchema = z.object({
  productId: objectIdSchema,
  quantity: z.coerce
    .number()
    .int("Quantity must be an integer")
    .min(1, "Quantity must be at least 1"),
  note: z.string().trim().max(300).optional().default(""),
});

const stockAdjustmentBodySchema = z.object({
  productId: objectIdSchema,
  countedQuantity: z.coerce
    .number()
    .int("Counted quantity must be an integer")
    .min(0, "Counted quantity cannot be negative"),
  note: z
    .string()
    .trim()
    .min(3, "Adjustment reason is required (min 3 characters)")
    .max(300),
});

const listMovementsQuerySchema = paginationQuerySchema.extend({
  productId: optionalObjectId,
  type: z
    .preprocess(
      (val) => (val === "" ? undefined : val),
      z.enum([MOVEMENT_TYPES.IN, MOVEMENT_TYPES.OUT, MOVEMENT_TYPES.ADJUST]).optional()
    ),
  fromDate: z.string().trim().optional(),
  toDate: z.string().trim().optional(),
});

module.exports = {
  stockOperationBodySchema,
  stockAdjustmentBodySchema,
  listMovementsQuerySchema,
};

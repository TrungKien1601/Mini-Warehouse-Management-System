const { z } = require("zod");
const { PRODUCT_UNITS } = require("../constants");
const { objectIdSchema, paginationQuerySchema } = require("./common.validator");

const optionalObjectId = z.preprocess(
  (val) => (val === "" || val === null || val === undefined ? undefined : val),
  objectIdSchema.optional()
);

const createProductBodySchema = z.object({
  sku: z.string().trim().min(2, "SKU is required").max(50).toUpperCase(),
  name: z.string().trim().min(2, "Product name is required").max(150),
  categoryId: objectIdSchema,
  supplierId: optionalObjectId,
  unit: z.enum(PRODUCT_UNITS).default("pcs"),
  costPrice: z.coerce.number().min(0, "Cost price cannot be negative"),
  sellingPrice: z.coerce.number().min(0, "Selling price cannot be negative"),
  quantity: z.coerce.number().int().min(0, "Initial quantity cannot be negative").default(0),
  minStock: z.coerce.number().int().min(0, "Min stock cannot be negative").default(5),
  description: z.string().trim().max(500).optional().default(""),
});

const updateProductBodySchema = z
  .object({
    sku: z.string().trim().min(2).max(50).toUpperCase().optional(),
    name: z.string().trim().min(2).max(150).optional(),
    categoryId: objectIdSchema.optional(),
    supplierId: z.preprocess(
      (val) => (val === "" ? null : val),
      objectIdSchema.nullable().optional()
    ),
    unit: z.enum(PRODUCT_UNITS).optional(),
    costPrice: z.coerce.number().min(0).optional(),
    sellingPrice: z.coerce.number().min(0).optional(),
    minStock: z.coerce.number().int().min(0).optional(),
    description: z.string().trim().max(500).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

const listProductsQuerySchema = paginationQuerySchema.extend({
  categoryId: optionalObjectId,
  supplierId: optionalObjectId,
  lowStock: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  sort: z
    .enum([
      "-createdAt",
      "createdAt",
      "name",
      "-name",
      "quantity",
      "-quantity",
      "sellingPrice",
      "-sellingPrice",
    ])
    .default("-createdAt"),
});

module.exports = {
  createProductBodySchema,
  updateProductBodySchema,
  listProductsQuerySchema,
};

const { z } = require("zod");

const optionalEmail = z.preprocess(
  (val) => (typeof val === "string" && val.trim() === "" ? "" : val),
  z.union([z.literal(""), z.string().trim().email("Invalid supplier email").toLowerCase()])
);

const createSupplierBodySchema = z.object({
  name: z.string().trim().min(2, "Supplier name is required").max(120),
  phone: z.string().trim().max(30).optional().default(""),
  email: optionalEmail.optional().default(""),
  address: z.string().trim().max(250).optional().default(""),
  isActive: z.boolean().optional().default(true),
});

const updateSupplierBodySchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().max(30).optional(),
    email: optionalEmail.optional(),
    address: z.string().trim().max(250).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

module.exports = {
  createSupplierBodySchema,
  updateSupplierBodySchema,
};

const { z } = require("zod");

const createCategoryBodySchema = z.object({
  name: z.string().trim().min(2, "Category name is required").max(80),
  description: z.string().trim().max(300).optional().default(""),
});

const updateCategoryBodySchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().max(300).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

module.exports = {
  createCategoryBodySchema,
  updateCategoryBodySchema,
};

const { z } = require("zod");

const objectIdRegex = /^[a-f\d]{24}$/i;

const objectIdSchema = z
  .string()
  .trim()
  .regex(objectIdRegex, "Invalid ID format");

const idParamSchema = z.object({
  id: objectIdSchema,
});

const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional().default(""),
});

module.exports = {
  objectIdSchema,
  idParamSchema,
  paginationQuerySchema,
};

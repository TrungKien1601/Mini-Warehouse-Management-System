const { z } = require("zod");
const { ROLES } = require("../constants");

const createUserBodySchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(72, "Password is too long"),
  role: z.enum([ROLES.ADMIN, ROLES.STAFF]).default(ROLES.STAFF),
});

const updateUserStatusBodySchema = z.object({
  isActive: z.boolean(),
});

module.exports = {
  createUserBodySchema,
  updateUserStatusBodySchema,
};

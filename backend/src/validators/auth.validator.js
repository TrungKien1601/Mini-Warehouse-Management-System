const { z } = require("zod");

const loginBodySchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

module.exports = {
  loginBodySchema,
};

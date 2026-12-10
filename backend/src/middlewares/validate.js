const AppError = require("../utils/AppError");

/**
 * Validate req.body, req.query, and/or req.params against Zod schemas.
 * Unknown properties are stripped automatically by default Zod object schemas.
 */
function validate(schemas = {}) {
  return (req, _res, next) => {
    const targets = ["params", "query", "body"];
    const collectedErrors = [];

    for (const target of targets) {
      const schema = schemas[target];
      if (!schema) continue;

      const parsed = schema.safeParse(req[target]);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          collectedErrors.push({
            location: target,
            field: issue.path.join(".") || target,
            message: issue.message,
          });
        }
      } else {
        req[target] = parsed.data;
      }
    }

    if (collectedErrors.length > 0) {
      return next(
        new AppError("Validation failed", 400, {
          errorCode: "VALIDATION_ERROR",
          errors: collectedErrors,
        })
      );
    }

    return next();
  };
}

module.exports = validate;

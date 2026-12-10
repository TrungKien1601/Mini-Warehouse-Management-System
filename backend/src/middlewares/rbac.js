const AppError = require("../utils/AppError");

/**
 * Restrict access to users holding one of the permitted roles.
 */
function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(
        new AppError("Authentication required", 401, { errorCode: "UNAUTHORIZED" })
      );
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError("Forbidden: you do not have permission for this action", 403, {
          errorCode: "FORBIDDEN",
        })
      );
    }
    return next();
  };
}

module.exports = authorize;

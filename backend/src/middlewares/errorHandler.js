const multer = require("multer");
const AppError = require("../utils/AppError");
const { env } = require("../config/env");

function notFoundHandler(req, _res, next) {
  next(
    new AppError(`Endpoint not found: ${req.method} ${req.originalUrl}`, 404, {
      errorCode: "NOT_FOUND",
    })
  );
}

function normalizeError(err) {
  if (err instanceof AppError) {
    return err;
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Uploaded image exceeds the 2MB size limit"
        : err.message;
    return new AppError(message, 400, { errorCode: "UPLOAD_ERROR" });
  }

  if (err.name === "CastError") {
    return new AppError(`Invalid ${err.path}: ${err.value}`, 400, {
      errorCode: "INVALID_ID",
    });
  }

  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return new AppError("Database validation failed", 400, {
      errorCode: "VALIDATION_ERROR",
      errors,
    });
  }

  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern || {});
    const fieldName = fields[0] || "value";
    return new AppError(`Duplicate ${fieldName} already exists`, 409, {
      errorCode: "DUPLICATE_KEY",
    });
  }

  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return new AppError("Invalid or expired authentication token", 401, {
      errorCode: "INVALID_TOKEN",
    });
  }

  return new AppError(err.message || "Internal server error", err.statusCode || 500, {
    errorCode: "INTERNAL_ERROR",
  });
}

function errorHandler(err, _req, res, _next) {
  const normalized = normalizeError(err);

  if (env.nodeEnv !== "test" && normalized.statusCode >= 500) {
    console.error("[ERROR]", err);
  }

  const payload = {
    success: false,
    message: normalized.message,
    errorCode: normalized.errorCode,
  };

  if (normalized.errors) {
    payload.errors = normalized.errors;
  }
  if (env.nodeEnv === "development" && err.stack) {
    payload.stack = err.stack;
  }

  return res.status(normalized.statusCode).json(payload);
}

module.exports = { notFoundHandler, errorHandler };

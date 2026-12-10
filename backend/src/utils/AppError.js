class AppError extends Error {
  /**
   * Create a structured operational error handled cleanly by global error middleware.
   */
  constructor(message, statusCode = 500, options = {}) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = options.errorCode || "APP_ERROR";
    this.errors = options.errors || undefined;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;

import config from "../config/env.js";

// ----------------------------------------
// Not Found Handler (404)
// Catches any request that didn't match
// a registered route. Must be registered
// AFTER all routes in server.js.
// ----------------------------------------
export function notFoundHandler(req, res) {
  res.status(404).json({
    error: "Not Found",
    message: `Route ${req.method} ${req.originalUrl} does not exist.`,
  });
}

// ----------------------------------------
// Global Error Handler
// Catches any error passed via next(err)
// or thrown inside async route handlers.
//
// Must have exactly 4 parameters for
// Express to recognize it as an error handler.
//
// Returns a consistent error shape:
// {
//   error:   string  — short error type
//   message: string  — human readable detail
//   stack?:  string  — only in development
// }
// ----------------------------------------
export function globalErrorHandler(err, req, res, next) {
  // Log every error server-side for debugging
  console.error(`[ERROR] ${req.method} ${req.originalUrl}`);
  console.error(`        ${err.message}`);
  if (config.isDev && err.stack) {
    console.error(err.stack);
  }

  // ----------------------------------------
  // Supabase / PostgreSQL Errors
  // Supabase returns errors with a `code` field
  // ----------------------------------------
  if (err.code) {
    switch (err.code) {
      // Unique constraint violation
      case "23505":
        return res.status(409).json({
          error: "Conflict",
          message: "A record with this data already exists.",
        });

      // Foreign key violation
      case "23503":
        return res.status(400).json({
          error: "Invalid Reference",
          message: "Referenced record does not exist.",
        });

      // Not null violation
      case "23502":
        return res.status(400).json({
          error: "Missing Required Field",
          message: `A required field is missing: ${err.column ?? "unknown"}`,
        });

      // Check constraint violation (e.g. score 1-5)
      case "23514":
        return res.status(400).json({
          error: "Constraint Violation",
          message: "A field value violates a database constraint.",
        });
    }
  }

  // ----------------------------------------
  // Mistral / Groq API Errors
  // Both SDKs throw errors with a status field
  // ----------------------------------------
  if (err.status === 401) {
    return res.status(401).json({
      error: "Unauthorized",
      message: "Invalid API key for an AI provider. Check your .env file.",
    });
  }

  if (err.status === 429) {
    return res.status(429).json({
      error: "Rate Limited",
      message: "An AI provider rate limit was hit. Please try again shortly.",
    });
  }

  if (err.status === 503) {
    return res.status(503).json({
      error: "Service Unavailable",
      message: "An AI provider is temporarily unavailable. Try again later.",
    });
  }

  // ----------------------------------------
  // Validation Errors
  // Thrown manually with a 400 status
  // ----------------------------------------
  if (err.status === 400 || err.statusCode === 400) {
    return res.status(400).json({
      error: "Bad Request",
      message: err.message,
    });
  }

  // ----------------------------------------
  // Generic Fallback
  // For any unhandled error type.
  // Hides internal details in production.
  // ----------------------------------------
  const statusCode = err.status || err.statusCode || 500;
  return res.status(statusCode).json({
    error: "Internal Server Error",
    message: config.isDev
      ? err.message
      : "Something went wrong. Please try again.",
    ...(config.isDev && { stack: err.stack }),
  });
}
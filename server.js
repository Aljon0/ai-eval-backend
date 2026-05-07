import express from "express";
import cors from "cors";
import morgan from "morgan";

import config from "./config/env.js";
import routes from "./routes/index.js";
import {
  notFoundHandler,
  globalErrorHandler,
} from "./middleware/errorHandler.js";

// ----------------------------------------
// App Setup
// ----------------------------------------
const app = express();

// ----------------------------------------
// Middleware
// ----------------------------------------

// CORS — only allow requests from the frontend URL
app.use(
  cors({
    origin: config.frontendUrl,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Parse incoming JSON request bodies
app.use(express.json());

// HTTP request logger (only in development)
if (config.isDev) {
  app.use(morgan("dev"));
}

// ----------------------------------------
// Routes
// All API routes are mounted under /api
// ----------------------------------------
app.use("/api", routes);

// ----------------------------------------
// Health Check
// Useful for verifying the server is alive
// ----------------------------------------
app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    environment: config.nodeEnv,
    timestamp: new Date().toISOString(),
  });
});

// ----------------------------------------
// 404 + Global Error Handler
// Imported from middleware/errorHandler.js
// Must be registered AFTER all routes.
// ----------------------------------------
app.use(notFoundHandler);
app.use(globalErrorHandler);

// ----------------------------------------
// Start Server
// ----------------------------------------
app.listen(config.port, () => {
  console.log(`✅ Server running on http://localhost:${config.port}`);
  console.log(`   Environment : ${config.nodeEnv}`);
  console.log(`   Frontend URL: ${config.frontendUrl}`);
});
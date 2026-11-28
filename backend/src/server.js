
import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import pool from "./db.js";

import conversationRoutes from "./routes/conversationRoutes.js";
import assistantRoutes from "./routes/assistantRoutes.js";
import legalSearchRoutes from "./routes/legalSearchRoutes.js";

const app = express();
const PORT = process.env.PORT || 5000;

// Security headers
app.use(helmet());

// Allow requests from your frontend
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type"],
  })
);

// Parse JSON requests
app.use(express.json({ limit: "1mb" }));

// API rate limiting
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many requests. Please try again later.",
    },
  })
);

// Backend health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Know Your Rights Backend is running.",
  });
});

// PostgreSQL health check
app.get("/api/db-health", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT current_database() AS database_name,
              NOW() AS server_time`
    );

    res.status(200).json({
      success: true,
      database: result.rows[0].database_name,
      serverTime: result.rows[0].server_time,
    });

  } catch (error) {
    console.error("Database health check failed:", error.message);

    res.status(503).json({
      success: false,
      message: "Database connection failed.",
    });
  }
});

// API routes
app.use("/api/conversations", conversationRoutes);
app.use("/api/assistant", assistantRoutes);
app.use("/api/legal", legalSearchRoutes);

// Unknown route handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found.",
  });
});

// Global error handler
app.use((error, req, res, next) => {
  console.error("Backend error:", error.message);

  if (res.headersSent) {
    return next(error);
  }

  res.status(error.status || 500).json({
    success: false,
    message:
      error.status && error.status < 500
        ? error.message
        : "Internal server error. Please try again later.",
  });
});

// Start server
app.listen(PORT, () => {
  console.log("--------------------------------");
  console.log("KNOW YOUR RIGHTS BACKEND");
  console.log("--------------------------------");
  console.log(`Server running on port ${PORT}`);
  console.log(`API: http://localhost:${PORT}/api/health`);
  console.log(`Database: http://localhost:${PORT}/api/db-health`);
  console.log(`Legal Search: http://localhost:${PORT}/api/legal/search?q=consumer`);
  console.log("--------------------------------");
});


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

// ==========================================
// SECURITY MIDDLEWARE
// ==========================================

app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type"],
  })
);

app.use(express.json({ limit: "1mb" }));

// ==========================================
// API RATE LIMITING
// ==========================================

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

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Know Your Rights Backend is running.",
  });
});

// ==========================================
// DATABASE HEALTH CHECK
// ==========================================

app.get("/api/db-health", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        current_database() AS database_name,
        NOW() AS server_time
    `);

    res.status(200).json({
      success: true,
      database: result.rows[0].database_name,
      serverTime: result.rows[0].server_time,
    });
  } catch (error) {
    console.error("Database health check failed:", error);

    res.status(503).json({
      success: false,
      message: "Database connection failed.",
    });
  }
});

// ==========================================
// API ROUTES
// ==========================================

app.use("/api/conversations", conversationRoutes);
app.use("/api/assistant", assistantRoutes);
app.use("/api/legal", legalSearchRoutes);

// ==========================================
// UNKNOWN ROUTE HANDLER
// ==========================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found.",
  });
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  console.error("Backend error:", error);

  // Zod validation errors
  if (error.name === "ZodError") {
    return res.status(400).json({
      success: false,
      message: "Invalid request data.",
      errors: error.issues,
    });
  }

  // PostgreSQL unique constraint violation
  if (error.code === "23505") {
    return res.status(409).json({
      success: false,
      message: "This record already exists.",
    });
  }

  // PostgreSQL foreign key violation
  if (error.code === "23503") {
    return res.status(400).json({
      success: false,
      message: "Referenced record does not exist.",
    });
  }

  // Other errors
  const statusCode =
    Number.isInteger(error.status) &&
    error.status >= 400 &&
    error.status < 500
      ? error.status
      : 500;

  res.status(statusCode).json({
    success: false,
    message:
      statusCode < 500
        ? error.message
        : "Internal server error. Please try again later.",
  });
});

// ==========================================
// START SERVER
// ==========================================

app.listen(PORT, () => {
  console.log("--------------------------------");
  console.log("KNOW YOUR RIGHTS BACKEND");
  console.log("--------------------------------");
  console.log(`Server running on port ${PORT}`);
  console.log(`API: http://localhost:${PORT}/api/health`);
  console.log(`Database: http://localhost:${PORT}/api/db-health`);
  console.log(
    `Legal Search: http://localhost:${PORT}/api/legal/search?q=consumer`
  );
  console.log("--------------------------------");
});

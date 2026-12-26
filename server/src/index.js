
// ATMOS AI backend server

import "dotenv/config";
import express from "express";
import cors from "cors";

import apiRoutes from "./routes/api.js";
import authRoutes from "./routes/auth.js";
import assistantRoutes from "./routes/assistant.js";

import { createDefaultAdmin } from "./userStore.js";
import { dataSource } from "./dataService.js";

const app = express();

const PORT = process.env.PORT || 5000;

const FRONTEND_URL =
  process.env.FRONTEND_URL || "http://localhost:5173";

// Middleware

app.use(cors({ origin: true }));

app.use(express.json());

// Print requests in the terminal

app.use((req, res, next) => {
  console.log(
    `${new Date().toLocaleTimeString()}  ${req.method}  ${req.url}`
  );

  next();
});

// Main route

app.get("/", (req, res) => {
  res.json({
    name: "ATMOS AI API",
    version: "1.0.0",
    docs: "/api/health"
  });
});

// Authentication routes

app.use("/api/auth", authRoutes);

// Independent AI assistant route

app.use("/api/assistant", assistantRoutes);

// Existing project and drone API routes

app.use("/api", apiRoutes);

// Unknown routes

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: `Route not found: ${req.method} ${req.url}`
  });
});

// Error handling

app.use((err, req, res, next) => {
  console.error(err);

  res.status(err.status || 500).json({
    success: false,
    error: err.message || "Server error"
  });
});

// Create default administrator

await createDefaultAdmin();

// Start server

app.listen(PORT, () => {

  console.log(
    `ATMOS AI API running on http://localhost:${PORT}`
  );

  console.log(
    `Website allowed from: ${FRONTEND_URL}`
  );

  console.log(
    `Data source: ${dataSource}`
  );

});


import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { prisma } from "./lib/prisma.js";
import productRoutes from "./routes/product.routes.js";
import orderRoutes from "./routes/order.routes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Welcome route
app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "Welcome to Tailyro Pet Co. API!",
    brand: "Tailyro Pet Co.",
    tagline: "Love Them. Spoil Them. Tailyro.",
  });
});

// Backend health check
app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    status: "Tailyro backend is running!",
  });
});

// Database connection test
app.get("/api/health/database", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      success: true,
      message: "Tailyro backend is successfully connected to PostgreSQL!",
      database: "Connected",
    });
  } catch (error) {
    console.error("Database connection error:", error);

    res.status(500).json({
      success: false,
      message: "Could not connect to the database.",
    });
  }
});

// Product routes
app.use("/api/products", productRoutes);

// Order routes
app.use("/api/orders", orderRoutes);

// Start server
app.listen(PORT, () => {
  console.log(`Tailyro server running at http://localhost:${PORT}`);
});

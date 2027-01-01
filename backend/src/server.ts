import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { prisma } from "./lib/prisma.js";
import productRoutes from "./routes/product.routes.js";
import orderRoutes from "./routes/order.routes.js";
import adminAuthRoutes from "./routes/adminAuth.routes.js";
import customerAuthRoutes from "./routes/customerAuth.routes.js";
import paymentRoutes from "./routes/payment.routes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = (
  process.env.FRONTEND_URL || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Requests without an Origin header are server-to-server or local tools.
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("This origin is not allowed by the API."));
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "X-Checkout-Token"],
  })
);

app.use(express.json({ limit: "1mb" }));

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

// Public product catalogue
app.use("/api/products", productRoutes);

// Customer order creation
app.use("/api/orders", orderRoutes);

// Payment start and payment lifecycle endpoints
app.use("/api/payments", paymentRoutes);

// Administrator authentication and session endpoints
app.use("/api/admin/auth", adminAuthRoutes);

// Customer registration, email/password login, Google login and sessions
app.use("/api/customer/auth", customerAuthRoutes);

// Start server
app.listen(PORT, () => {
  console.log(`Tailyro server running at http://localhost:${PORT}`);
});

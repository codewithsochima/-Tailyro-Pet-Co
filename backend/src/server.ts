import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { prisma } from "./lib/prisma.js";
import productRoutes from "./routes/product.routes.js";
import orderRoutes from "./routes/order.routes.js";
import adminAuthRoutes from "./routes/adminAuth.routes.js";
import customerAuthRoutes from "./routes/customerAuth.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import { expireDueStockReservations } from "./lib/stockReservationExpiry.js";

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

// Preserve the exact raw bytes for Paystack webhook signature validation.
app.use("/api/payments/webhook", express.raw({ type: "application/json", limit: "1mb" }));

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

// Release expired stock reservations once per minute. The database transaction
// and conditional status update make this safe across multiple backend instances.
const STOCK_RESERVATION_SWEEP_INTERVAL_MS = 60 * 1000;
let stockReservationSweepRunning = false;

async function runStockReservationSweep() {
  if (stockReservationSweepRunning) return;

  stockReservationSweepRunning = true;
  try {
    const result = await expireDueStockReservations();
    if (result.expired > 0 || result.failed > 0) {
      console.log("Stock reservation expiry sweep:", result);
    }
  } catch (error) {
    console.error("Stock reservation expiry sweep failed:", error);
  } finally {
    stockReservationSweepRunning = false;
  }
}

// Run once at startup, then check for expired reservations every minute.
void runStockReservationSweep();
setInterval(() => {
  void runStockReservationSweep();
}, STOCK_RESERVATION_SWEEP_INTERVAL_MS);

// Start server
app.listen(PORT, () => {
  console.log(`Tailyro server running at http://localhost:${PORT}`);
});

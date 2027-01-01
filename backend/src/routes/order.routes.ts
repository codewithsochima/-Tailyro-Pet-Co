import { Router } from "express";
import { createHash, randomBytes } from "node:crypto";
import { optionalCustomer, requireCustomer } from "../lib/customerAuth.js";
import { requireAdmin } from "../lib/adminAuth.js";
import { prisma } from "../lib/prisma.js";

const router = Router();

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}


// List orders for authenticated administrators.
router.get("/admin", requireAdmin, async (req, res) => {
  try {
    const rawLimit = Number(req.query.limit ?? 25);
    const rawPage = Number(req.query.page ?? 1);
    const limit = Number.isInteger(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 25;
    const page = Number.isInteger(rawPage) ? Math.max(rawPage, 1) : 1;
    const status = typeof req.query.status === "string" ? req.query.status.trim().toUpperCase() : "";
    const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 120) : "";
    const validStatuses = [
      "PENDING",
      "APPROVED",
      "REJECTED",
      "PROCESSING",
      "SHIPPED",
      "DELIVERED",
      "CANCELLED",
    ];

    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "The requested order status is invalid.",
      });
    }

    const where = {
      ...(status ? { status: status as
        | "PENDING"
        | "APPROVED"
        | "REJECTED"
        | "PROCESSING"
        | "SHIPPED"
        | "DELIVERED"
        | "CANCELLED" } : {}),
      ...(search
        ? {
            OR: [
              { orderNumber: { contains: search, mode: "insensitive" as const } },
              { customerName: { contains: search, mode: "insensitive" as const } },
              { customerEmail: { contains: search, mode: "insensitive" as const } },
              { customerPhone: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          orderNumber: true,
          customerName: true,
          customerEmail: true,
          customerPhone: true,
          country: true,
          addressLine1: true,
          addressLine2: true,
          city: true,
          state: true,
          postalCode: true,
          subtotal: true,
          shippingCost: true,
          total: true,
          currency: true,
          status: true,
          paymentStatus: true,
          createdAt: true,
          updatedAt: true,
          items: {
            select: {
              id: true,
              productName: true,
              productImage: true,
              quantity: true,
              unitPrice: true,
              lineTotal: true,
            },
          },
        },
      }),
      prisma.order.count({ where }),
    ]);

    return res.json({
      success: true,
      orders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Admin order list error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load store orders.",
    });
  }
});

// Return one order to an authenticated administrator.
router.get("/admin/:orderId", requireAdmin, async (req, res) => {
  try {
    const orderIdParam = req.params.orderId;
    const orderId = Array.isArray(orderIdParam) ? orderIdParam[0] : orderIdParam;

    if (!orderId || orderId.length > 100) {
      return res.status(400).json({
        success: false,
        message: "A valid order ID is required.",
      });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        orderNumber: true,
        customerId: true,
        customerName: true,
        customerEmail: true,
        customerPhone: true,
        country: true,
        addressLine1: true,
        addressLine2: true,
        city: true,
        state: true,
        postalCode: true,
        subtotal: true,
        shippingCost: true,
        total: true,
        currency: true,
        status: true,
        paymentStatus: true,
        createdAt: true,
        updatedAt: true,
        items: {
          select: {
            id: true,
            productName: true,
            productImage: true,
            quantity: true,
            unitPrice: true,
            lineTotal: true,
          },
        },
        statusHistory: {
          orderBy: { createdAt: "desc" },
          take: 20,
          select: {
            id: true,
            fromStatus: true,
            toStatus: true,
            note: true,
            createdAt: true,
            admin: { select: { fullName: true } },
          },
        },
      },
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "The requested order could not be found.",
      });
    }

    return res.json({ success: true, order });
  } catch (error) {
    console.error("Admin order detail error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load this order.",
    });
  }
});

// Update an order's fulfilment status and record who made the change.
router.patch("/admin/:orderId/status", requireAdmin, async (req, res) => {
  try {
    const orderIdParam = req.params.orderId;
    const orderId = Array.isArray(orderIdParam) ? orderIdParam[0] : orderIdParam;
    const admin = res.locals.adminUser as { id: string } | undefined;

    if (!orderId || orderId.length > 100 || !admin?.id || !isObject(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Valid order information is required.",
      });
    }

    const requestedStatus = req.body.status;
    const allowedStatuses = [
      "PENDING",
      "APPROVED",
      "REJECTED",
      "PROCESSING",
      "SHIPPED",
      "DELIVERED",
      "CANCELLED",
    ];

    if (typeof requestedStatus !== "string" || !allowedStatuses.includes(requestedStatus)) {
      return res.status(400).json({
        success: false,
        message: "The requested order status is invalid.",
      });
    }

    const note = req.body.note;
    if (note !== undefined && (typeof note !== "string" || note.trim().length > 500)) {
      return res.status(400).json({
        success: false,
        message: "The status note must be 500 characters or fewer.",
      });
    }

    const transitions: Record<string, string[]> = {
      PENDING: ["APPROVED", "REJECTED", "CANCELLED"],
      APPROVED: ["PROCESSING", "CANCELLED"],
      PROCESSING: ["SHIPPED", "CANCELLED"],
      SHIPPED: ["DELIVERED"],
      DELIVERED: [],
      REJECTED: [],
      CANCELLED: [],
    };

    const updatedOrder = await prisma.$transaction(async (transaction) => {
      const existing = await transaction.order.findUnique({
        where: { id: orderId },
        select: { id: true, status: true, paymentStatus: true },
      });

      if (!existing) return null;

      if (!transitions[existing.status]?.includes(requestedStatus)) {
        throw new Error("INVALID_STATUS_TRANSITION");
      }

      // An order cannot enter fulfilment until the backend has verified payment.
      if (requestedStatus === "APPROVED" && existing.paymentStatus !== "PAID") {
        throw new Error("UNPAID_ORDER_APPROVAL");
      }

      const nextStatus = requestedStatus as typeof existing.status;
      const updateResult = await transaction.order.updateMany({
        where: {
          id: orderId,
          status: existing.status,
          paymentStatus: existing.paymentStatus,
        },
        data: { status: nextStatus },
      });

      if (updateResult.count !== 1) {
        throw new Error("ORDER_STATUS_CONFLICT");
      }

      await transaction.orderStatusHistory.create({
        data: {
          orderId,
          adminId: admin.id,
          fromStatus: existing.status,
          toStatus: nextStatus,
          note: typeof note === "string" && note.trim() ? note.trim() : null,
        },
      });

      return transaction.order.findUnique({
        where: { id: orderId },
        select: {
          id: true,
          orderNumber: true,
          status: true,
          paymentStatus: true,
          updatedAt: true,
        },
      });
    });

    if (!updatedOrder) {
      return res.status(404).json({
        success: false,
        message: "The requested order could not be found.",
      });
    }

    return res.json({
      success: true,
      message: "Order status updated successfully.",
      order: updatedOrder,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_STATUS_TRANSITION") {
      return res.status(409).json({
        success: false,
        message: "That status change is not allowed for this order.",
      });
    }

    if (error instanceof Error && error.message === "UNPAID_ORDER_APPROVAL") {
      return res.status(409).json({
        success: false,
        message: "This order cannot be approved until its payment has been verified.",
      });
    }

    if (error instanceof Error && error.message === "ORDER_STATUS_CONFLICT") {
      return res.status(409).json({
        success: false,
        message: "This order was updated elsewhere. Refresh and try again.",
      });
    }

    console.error("Admin order status update error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update this order.",
    });
  }
});

// Return only orders belonging to the authenticated customer.
router.get("/mine", requireCustomer, async (_req, res) => {
  try {
    const customerId = res.locals.customer.id as string;
    const orders = await prisma.order.findMany({
      where: { customerId },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        orderNumber: true,
        customerName: true,
        customerEmail: true,
        subtotal: true,
        shippingCost: true,
        total: true,
        currency: true,
        status: true,
        paymentStatus: true,
        createdAt: true,
        updatedAt: true,
        items: {
          select: {
            id: true,
            productName: true,
            productImage: true,
            quantity: true,
            unitPrice: true,
            lineTotal: true,
          },
        },
      },
    });

    return res.json({
      success: true,
      orders,
    });
  } catch (error) {
    console.error("Fetch customer orders error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load your orders.",
    });
  }
});

// Create an order for a signed-in customer or a guest.
router.post("/", optionalCustomer, async (req, res) => {
  try {
    const body: unknown = req.body;

    if (!isObject(body)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order information.",
      });
    }

    const {
      customerName,
      customerEmail,
      customerPhone,
      country,
      addressLine1,
      addressLine2,
      city,
      state,
      postalCode,
      items,
    } = body;

    if (
      !isText(customerName) ||
      !isText(customerEmail) ||
      !isText(customerPhone) ||
      !isText(country) ||
      !isText(addressLine1) ||
      !isText(city) ||
      !isText(state) ||
      !isText(postalCode)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required customer and delivery information.",
      });
    }

    const email = customerEmail.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Your order must contain between 1 and 50 items.",
      });
    }

    const requestedItems: { variantId: string; quantity: number }[] = [];

    for (const item of items) {
      if (
        !isObject(item) ||
        !isText(item.variantId) ||
        !Number.isSafeInteger(item.quantity) ||
        (item.quantity as number) < 1 ||
        (item.quantity as number) > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "One or more order items are invalid.",
        });
      }

      requestedItems.push({
        variantId: item.variantId.trim(),
        quantity: item.quantity as number,
      });
    }

    const variantIds = requestedItems.map((item) => item.variantId);

    if (new Set(variantIds).size !== variantIds.length) {
      return res.status(400).json({
        success: false,
        message: "Duplicate product variants are not allowed.",
      });
    }

    const customer = res.locals.customer as
      | { id: string; email: string; firstName: string; lastName: string }
      | null
      | undefined;

    if (customer && customer.email.toLowerCase() !== email) {
      return res.status(400).json({
        success: false,
        message: "Use the email address associated with your signed-in account.",
      });
    }

    const variants = await prisma.productVariant.findMany({
      where: {
        id: { in: variantIds },
        isActive: true,
        product: { isActive: true },
      },
      include: {
        product: {
          include: {
            images: {
              orderBy: { position: "asc" },
              take: 1,
            },
          },
        },
      },
    });

    if (variants.length !== requestedItems.length) {
      return res.status(400).json({
        success: false,
        message: "One or more products are unavailable.",
      });
    }

    const variantMap = new Map(
      variants.map((variant) => [variant.id, variant])
    );

    const orderItems = requestedItems.map((requestedItem) => {
      const variant = variantMap.get(requestedItem.variantId);

      if (!variant) {
        throw new Error("An order product could not be found.");
      }

      if (variant.stockQuantity < requestedItem.quantity) {
        throw new Error(`Insufficient stock for ${variant.product.name}.`);
      }

      const unitPriceCents = Math.round(Number(variant.price) * 100);
      const lineTotalCents = unitPriceCents * requestedItem.quantity;

      return {
        productVariantId: variant.id,
        sourceProductId: variant.productId,
        productName: variant.product.name,
        productImage: variant.product.images[0]?.imageUrl ?? null,
        quantity: requestedItem.quantity,
        unitPrice: Number((unitPriceCents / 100).toFixed(2)),
        lineTotal: Number((lineTotalCents / 100).toFixed(2)),
        cjProductId: variant.cjProductId,
        cjVariantId: variant.cjVariantId,
      };
    });

    const subtotalCents = orderItems.reduce(
      (sum, item) => sum + Math.round(item.lineTotal * 100),
      0
    );
    const subtotal = Number((subtotalCents / 100).toFixed(2));
    const shippingCost = 0;
    const total = subtotal;

    // Guest orders receive a high-entropy checkout capability. Only its hash is stored.
    const checkoutAccessToken = customer ? null : randomBytes(32).toString("base64url");
    const checkoutTokenHash = checkoutAccessToken
      ? createHash("sha256").update(checkoutAccessToken).digest("hex")
      : null;

    const order = await prisma.$transaction(async (transaction) => {
      const dateKey = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const counters = await transaction.$queryRaw<Array<{ lastNumber: number }>>`
        INSERT INTO "OrderNumberCounter" ("dateKey", "lastNumber", "updatedAt")
        VALUES (${dateKey}, 1, CURRENT_TIMESTAMP)
        ON CONFLICT ("dateKey")
        DO UPDATE SET
          "lastNumber" = "OrderNumberCounter"."lastNumber" + 1,
          "updatedAt" = CURRENT_TIMESTAMP
        RETURNING "lastNumber"
      `;

      const nextNumber = counters[0]?.lastNumber;
      if (!nextNumber) {
        throw new Error("Unable to generate a unique order number.");
      }

      const orderNumber = `TLY-${dateKey}-${String(nextNumber).padStart(4, "0")}`;

      return transaction.order.create({
        data: {
          orderNumber,
          ...(customer ? { customerId: customer.id } : {}),
          ...(checkoutTokenHash ? { checkoutTokenHash } : {}),
          customerName: customerName.trim(),
          customerEmail: email,
          customerPhone: customerPhone.trim(),
          country: country.trim(),
          addressLine1: addressLine1.trim(),
          addressLine2: isText(addressLine2) ? addressLine2.trim() : null,
          city: city.trim(),
          state: state.trim(),
          postalCode: postalCode.trim(),
          currency: "USD",
          subtotal,
          shippingCost,
          total,
          status: "PENDING",
          paymentStatus: "PENDING",
          items: {
            create: orderItems,
          },
        },
        include: { items: true },
      });
    });

    return res.status(201).json({
      success: true,
      message: "Your order has been received.",
      order,
      ...(checkoutAccessToken ? { checkoutAccessToken } : {}),
    });
  } catch (error) {
    console.error("Create order error:", error);
    const message =
      error instanceof Error ? error.message : "Unable to create order.";

    if (
      message.startsWith("Insufficient stock") ||
      message === "An order product could not be found."
    ) {
      return res.status(409).json({ success: false, message });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create your order.",
    });
  }
});

export default router;

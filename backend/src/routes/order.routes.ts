
import { Router } from "express";
import { prisma } from "../lib/prisma.js";

const router = Router();

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

// Create a customer order
router.post("/", async (req, res) => {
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

    // Retrieve prices and product information from the database.
    const variants = await prisma.productVariant.findMany({
      where: {
        id: { in: variantIds },
        isActive: true,
        product: {
          isActive: true,
        },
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

    let subtotalCents = 0;

    const orderItems = requestedItems.map((requestedItem) => {
      const variant = variantMap.get(requestedItem.variantId);

      if (!variant) {
        throw new Error("An order product could not be found.");
      }

      if (variant.stockQuantity < requestedItem.quantity) {
        throw new Error(
          `Insufficient stock for ${variant.product.name}.`
        );
      }

      const unitPriceCents = Math.round(
        Number(variant.price) * 100
      );

      const lineTotalCents =
        unitPriceCents * requestedItem.quantity;

      subtotalCents += lineTotalCents;

      return {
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

    const subtotal = Number((subtotalCents / 100).toFixed(2));

    // Shipping is not calculated yet.
    const shippingCost = 0;
    const total = subtotal;

    const order = await prisma.order.create({
      data: {
        customerName: customerName.trim(),
        customerEmail: email,
        customerPhone: customerPhone.trim(),
        country: country.trim(),
        addressLine1: addressLine1.trim(),
        addressLine2: isText(addressLine2)
          ? addressLine2.trim()
          : null,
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
      include: {
        items: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Your order has been received.",
      order,
    });
  } catch (error) {
    console.error("Create order error:", error);

    const message =
      error instanceof Error ? error.message : "Unable to create order.";

    if (
      message.startsWith("Insufficient stock") ||
      message === "An order product could not be found."
    ) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create your order.",
    });
  }
});

export default router;

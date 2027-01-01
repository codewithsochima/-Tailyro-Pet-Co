import { Router } from "express";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { optionalCustomer } from "../lib/customerAuth.js";
import { prisma } from "../lib/prisma.js";
import { releaseStockReservation, reserveStockForOrder } from "../lib/stockReservation.js";

const router = Router();
const RESERVATION_MINUTES = 20;

type PaystackInitializeResponse = {
  status?: boolean;
  message?: string;
  data?: {
    authorization_url?: string;
    access_code?: string;
    reference?: string;
  };
};

function toMinorUnits(value: { toString(): string }): number | null {
  const amount = value.toString();
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(amount);

  if (!match) return null;

  const whole = Number(match[1]);
  const fraction = Number((match[2] ?? "").padEnd(2, "0"));
  const minorUnits = whole * 100 + fraction;

  return Number.isSafeInteger(minorUnits) && minorUnits > 0
    ? minorUnits
    : null;
}

function guestTokenMatches(token: string | undefined, storedHash: string | null) {
  if (!token || !storedHash || token.length > 200) return false;

  const suppliedHash = createHash("sha256").update(token).digest();
  const expectedHash = Buffer.from(storedHash, "hex");

  return (
    expectedHash.length === suppliedHash.length &&
    timingSafeEqual(expectedHash, suppliedHash)
  );
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

router.post("/:orderId/start", optionalCustomer, async (req, res) => {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (!secretKey) {
    return res.status(503).json({
      success: false,
      message: "Online payment is not configured yet. Please try again later.",
    });
  }

  let callbackUrl: string | undefined;
  if (process.env.PAYSTACK_CALLBACK_URL) {
    try {
      const parsedCallback = new URL(process.env.PAYSTACK_CALLBACK_URL);
      if (
        (process.env.NODE_ENV === "production" && parsedCallback.protocol !== "https:") ||
        !["http:", "https:"].includes(parsedCallback.protocol)
      ) {
        throw new Error("Invalid callback URL protocol");
      }
      callbackUrl = parsedCallback.toString();
    } catch {
      return res.status(503).json({
        success: false,
        message: "Payment callback settings are not valid. Please contact the store.",
      });
    }
  }

  const orderIdParam = req.params.orderId;
  const orderId = Array.isArray(orderIdParam) ? orderIdParam[0] : orderIdParam;

  if (!orderId || orderId.length > 100) {
    return res.status(400).json({
      success: false,
      message: "A valid order ID is required.",
    });
  }

  try {
    const customer = res.locals.customer as { id: string } | null | undefined;
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          select: {
            productVariantId: true,
            quantity: true,
          },
        },
      },
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "The order could not be found.",
      });
    }

    if (order.customerId) {
      if (!customer || customer.id !== order.customerId) {
        return res.status(403).json({
          success: false,
          message: "You are not allowed to pay for this order.",
        });
      }
    } else {
      const checkoutToken = req.get("x-checkout-token");
      if (!guestTokenMatches(checkoutToken, order.checkoutTokenHash)) {
        return res.status(403).json({
          success: false,
          message: "The guest checkout proof is missing or invalid.",
        });
      }
    }

    if (order.status !== "PENDING") {
      return res.status(409).json({
        success: false,
        message: "This order is no longer waiting for payment.",
      });
    }

    if (order.paymentStatus !== "PENDING" && order.paymentStatus !== "FAILED") {
      return res.status(409).json({
        success: false,
        message: "This order is not available for a new payment attempt.",
      });
    }

    if (order.currency !== "USD") {
      return res.status(409).json({
        success: false,
        message: "This order does not use the store's payment currency.",
      });
    }

    if (
      order.items.length === 0 ||
      order.items.some((item) => !item.productVariantId || item.quantity < 1)
    ) {
      return res.status(409).json({
        success: false,
        message: "This order is missing stock item details and cannot be paid online.",
      });
    }

    const amount = toMinorUnits(order.total);
    if (amount === null) {
      return res.status(409).json({
        success: false,
        message: "The order total is not a valid payment amount.",
      });
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + RESERVATION_MINUTES * 60 * 1000);
    const reference = `TLY-${order.orderNumber}-${randomBytes(10).toString("hex")}`;

    const attempt = await prisma.$transaction(async (transaction) => {
      const latestPending = await transaction.paymentAttempt.findFirst({
        where: { orderId, status: "PENDING" },
        orderBy: { createdAt: "desc" },
      });

      if (latestPending && latestPending.expiresAt && latestPending.expiresAt > now) {
        if (latestPending.checkoutUrl) {
          return {
            id: latestPending.id,
            reference: latestPending.reference,
            checkoutUrl: latestPending.checkoutUrl,
            reused: true,
          };
        }

        throw new Error("PAYMENT_INITIALIZATION_PENDING");
      }

      if (latestPending) {
        await transaction.paymentAttempt.update({
          where: { id: latestPending.id },
          data: {
            status: "EXPIRED",
            failureMessage: "The payment attempt expired before checkout was completed.",
          },
        });
      }

      const reservation = await reserveStockForOrder(
        transaction,
        orderId,
        order.items.map((item) => ({
          productVariantId: item.productVariantId as string,
          quantity: item.quantity,
        })),
        expiresAt,
      );

      const created = await transaction.paymentAttempt.create({
        data: {
          orderId,
          reference,
          amount: order.total,
          currency: "USD",
          status: "PENDING",
          expiresAt: reservation.expiresAt,
        },
      });

      await transaction.order.update({
        where: { id: orderId },
        data: { paymentStatus: "PENDING" },
      });

      return {
        id: created.id,
        reference: created.reference,
        checkoutUrl: null,
        reused: false,
      };
    });

    if (attempt.checkoutUrl) {
      return res.json({
        success: true,
        authorizationUrl: attempt.checkoutUrl,
        reference: attempt.reference,
        reused: true,
      });
    }

    const payload: Record<string, unknown> = {
      email: order.customerEmail,
      amount: String(amount),
      currency: "USD",
      reference: attempt.reference,
      metadata: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        paymentAttemptId: attempt.id,
      },
    };

    if (callbackUrl) {
      payload.callback_url = callbackUrl;
    }

    let providerResponse: Response;
    try {
      providerResponse = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      // The request may have reached Paystack even if the response was lost.
      // Keep the attempt and reservation pending until expiry/reconciliation.
      return res.status(502).json({
        success: false,
        message: "We could not confirm the payment setup response. Please wait before trying again.",
      });
    }

    let providerResult: PaystackInitializeResponse;
    try {
      const parsed: unknown = await providerResponse.json();
      if (!isObject(parsed)) throw new Error("Invalid provider response");
      providerResult = parsed as PaystackInitializeResponse;
    } catch {
      return res.status(502).json({
        success: false,
        message: "The payment provider returned an unreadable response. Please wait and contact support before trying again.",
      });
    }

    if (providerResult.status !== true) {
      if (providerResponse.status >= 400 && providerResponse.status < 500) {
        await prisma.$transaction(async (transaction) => {
          await transaction.paymentAttempt.update({
            where: { id: attempt.id },
            data: {
              status: "FAILED",
              failureMessage: (providerResult.message || "Payment setup was rejected.").slice(0, 500),
            },
          });

          const reservation = await transaction.stockReservation.findUnique({
            where: { orderId },
            select: { id: true },
          });

          if (reservation) {
            await releaseStockReservation(transaction, reservation.id, "RELEASED");
          }

          await transaction.order.update({
            where: { id: orderId },
            data: { paymentStatus: "FAILED" },
          });
        });
      }

      return res.status(502).json({
        success: false,
        message: "The payment provider could not start this payment. Please try again later.",
      });
    }

    const authorizationUrl = providerResult.data?.authorization_url;
    const returnedReference = providerResult.data?.reference;
    const accessCode = providerResult.data?.access_code;

    let safeCheckoutUrl = false;
    try {
      const parsedUrl = new URL(authorizationUrl || "");
      safeCheckoutUrl =
        parsedUrl.protocol === "https:" &&
        parsedUrl.hostname === "checkout.paystack.com";
    } catch {
      safeCheckoutUrl = false;
    }

    if (!safeCheckoutUrl || returnedReference !== attempt.reference || !accessCode) {
      return res.status(502).json({
        success: false,
        message: "The payment provider returned an invalid checkout response. Please contact support before trying again.",
      });
    }

    await prisma.paymentAttempt.update({
      where: { id: attempt.id },
      data: {
        checkoutUrl: authorizationUrl,
        accessCode,
      },
    });

    return res.json({
      success: true,
      authorizationUrl,
      reference: attempt.reference,
      expiresAt: expiresAt.toISOString(),
    });
  } catch (error) {
    if (error instanceof Error && error.message === "PAYMENT_INITIALIZATION_PENDING") {
      return res.status(409).json({
        success: false,
        message: "A payment setup request is already being processed. Please wait before trying again.",
      });
    }

    if (
      error instanceof Error &&
      (error.message === "INSUFFICIENT_STOCK" ||
        error.message === "RESERVATION_ITEMS_MISMATCH" ||
        error.message === "RESERVATION_ALREADY_COMMITTED")
    ) {
      return res.status(409).json({
        success: false,
        message: "The requested stock is no longer available for this order. Please contact support.",
      });
    }

    console.error("Start payment error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to start payment for this order.",
    });
  }
});

export default router;

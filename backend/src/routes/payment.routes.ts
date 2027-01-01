import { Router } from "express";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { optionalCustomer } from "../lib/customerAuth.js";
import { prisma } from "../lib/prisma.js";
import { commitStockReservation, releaseStockReservation, reserveStockForOrder } from "../lib/stockReservation.js";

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


type PaystackVerifyResponse = {
  status?: boolean;
  message?: string;
  data?: {
    id?: number | string;
    status?: string;
    reference?: string;
    amount?: number;
    currency?: string;
    paid_at?: string | null;
  };
};

router.post("/:orderId/verify", optionalCustomer, async (req, res) => {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey) {
    return res.status(503).json({
      success: false,
      message: "Online payment is not configured yet. Please try again later.",
    });
  }

  const orderIdParam = req.params.orderId;
  const orderId = Array.isArray(orderIdParam) ? orderIdParam[0] : orderIdParam;
  const reference =
    typeof req.body?.reference === "string" ? req.body.reference.trim() : "";

  if (!orderId || orderId.length > 100 || !reference || reference.length > 200) {
    return res.status(400).json({
      success: false,
      message: "A valid order ID and payment reference are required.",
    });
  }

  try {
    const customer = res.locals.customer as { id: string } | null | undefined;
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        customerId: true,
        checkoutTokenHash: true,
        total: true,
        currency: true,
      },
    });

    if (!order) {
      return res.status(404).json({ success: false, message: "The order could not be found." });
    }

    if (order.customerId) {
      if (!customer || customer.id !== order.customerId) {
        return res.status(403).json({ success: false, message: "You are not allowed to verify this order." });
      }
    } else if (!guestTokenMatches(req.get("x-checkout-token"), order.checkoutTokenHash)) {
      return res.status(403).json({ success: false, message: "The guest checkout proof is missing or invalid." });
    }

    const attempt = await prisma.paymentAttempt.findFirst({
      where: { orderId, reference, provider: "PAYSTACK" },
      select: { id: true, amount: true, currency: true, status: true, providerTransactionId: true },
    });

    if (!attempt) {
      return res.status(404).json({ success: false, message: "The payment attempt could not be found." });
    }

    if (attempt.status === "SUCCEEDED") {
      const currentOrder = await prisma.order.findUnique({
        where: { id: orderId },
        select: { paymentStatus: true },
      });
      return res.json({
        success: currentOrder?.paymentStatus === "PAID",
        verified: currentOrder?.paymentStatus === "PAID",
        manualReview: currentOrder?.paymentStatus === "DISPUTED",
        message: currentOrder?.paymentStatus === "PAID"
          ? "This payment has already been verified."
          : "This payment requires store review. Please contact support.",
      });
    }

    if (attempt.status !== "PENDING") {
      return res.status(409).json({
        success: false,
        message: "This payment attempt is no longer available for verification.",
      });
    }

    const expectedAmount = toMinorUnits(attempt.amount);
    const orderAmount = toMinorUnits(order.total);
    if (
      expectedAmount === null ||
      orderAmount === null ||
      expectedAmount !== orderAmount ||
      attempt.currency !== "USD" ||
      order.currency !== "USD"
    ) {
      return res.status(409).json({
        success: false,
        message: "The saved payment amount or currency does not match the order.",
      });
    }

    let providerResponse: Response;
    try {
      providerResponse = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${secretKey}`,
            Accept: "application/json",
          },
          signal: AbortSignal.timeout(15000),
        }
      );
    } catch {
      return res.status(502).json({
        success: false,
        message: "We could not reach the payment provider to verify this payment. Please try again.",
      });
    }

    let providerResult: PaystackVerifyResponse;
    try {
      const parsed: unknown = await providerResponse.json();
      if (!isObject(parsed)) throw new Error("Invalid provider response");
      providerResult = parsed as PaystackVerifyResponse;
    } catch {
      return res.status(502).json({
        success: false,
        message: "The payment provider returned an unreadable verification response.",
      });
    }

    if (!providerResponse.ok || providerResult.status !== true || !providerResult.data) {
      return res.status(502).json({
        success: false,
        message: "The payment provider could not verify this transaction. Please try again.",
      });
    }

    const verified = providerResult.data;
    if (
      verified.reference !== reference ||
      verified.status !== "success" ||
      verified.amount !== expectedAmount ||
      verified.currency !== "USD" ||
      (verified.id !== undefined && !/^[0-9]+$/.test(String(verified.id)))
    ) {
      return res.status(409).json({
        success: false,
        verified: false,
        message: "The provider transaction details do not match this order. The order has not been marked as paid.",
      });
    }

    const transactionId = verified.id === undefined ? null : String(verified.id);
    const paidAt = verified.paid_at ? new Date(verified.paid_at) : new Date();
    if (Number.isNaN(paidAt.getTime())) {
      return res.status(502).json({
        success: false,
        message: "The provider returned an invalid payment date. Please contact support.",
      });
    }

    const result = await prisma.$transaction(async (transaction) => {
      // Serialize verification attempts for this payment so concurrent callback
      // and webhook requests cannot commit or dispute the same reservation twice.
      await transaction.$queryRaw`SELECT "id" FROM "PaymentAttempt" WHERE "id" = ${attempt.id} FOR UPDATE`;
      const latestAttempt = await transaction.paymentAttempt.findUnique({
        where: { id: attempt.id },
      });
      const latestOrder = await transaction.order.findUnique({
        where: { id: orderId },
      });

      if (!latestAttempt || !latestOrder) {
        throw new Error("PAYMENT_RECORD_NOT_FOUND");
      }

      if (latestAttempt.status === "SUCCEEDED") {
        return {
          paid: latestOrder.paymentStatus === "PAID",
          manualReview: latestOrder.paymentStatus === "DISPUTED",
        };
      }

      if (latestAttempt.status !== "PENDING") {
        throw new Error("PAYMENT_ATTEMPT_NOT_PENDING");
      }

      const reservation = await transaction.stockReservation.findUnique({
        where: { orderId },
        select: { id: true, status: true, expiresAt: true },
      });

      const canCommit =
        reservation?.status === "ACTIVE" &&
        reservation.expiresAt > new Date();

      if (!canCommit || !reservation) {
        await transaction.paymentAttempt.update({
          where: { id: attempt.id },
          data: {
            status: "SUCCEEDED",
            providerTransactionId: transactionId,
            paidAt,
            failureMessage: "Provider confirmed payment after the stock reservation expired or became unavailable. Manual review is required.",
          },
        });
        await transaction.order.update({
          where: { id: orderId },
          data: { paymentStatus: "DISPUTED" },
        });
        return { paid: false, manualReview: true };
      }

      const committed = await commitStockReservation(transaction, reservation.id);
      if (!committed) {
        await transaction.paymentAttempt.update({
          where: { id: attempt.id },
          data: {
            status: "SUCCEEDED",
            providerTransactionId: transactionId,
            paidAt,
            failureMessage: "Provider confirmed payment but stock reservation could not be committed. Manual review is required.",
          },
        });
        await transaction.order.update({
          where: { id: orderId },
          data: { paymentStatus: "DISPUTED" },
        });
        return { paid: false, manualReview: true };
      }

      await transaction.paymentAttempt.update({
        where: { id: attempt.id },
        data: {
          status: "SUCCEEDED",
          providerTransactionId: transactionId,
          paidAt,
          failureMessage: null,
        },
      });
      await transaction.order.update({
        where: { id: orderId },
        data: { paymentStatus: "PAID" },
      });

      return { paid: true, manualReview: false };
    });

    if (result.manualReview) {
      return res.status(202).json({
        success: true,
        verified: true,
        paid: false,
        manualReview: true,
        message: "Paystack confirmed the payment, but the stock reservation is no longer valid. The store must review this payment before fulfilment.",
      });
    }

    return res.json({
      success: true,
      verified: true,
      paid: result.paid,
      message: "Payment verified successfully.",
    });
  } catch (error) {
    if (error instanceof Error && error.message === "PAYMENT_ATTEMPT_NOT_PENDING") {
      return res.status(409).json({
        success: false,
        message: "This payment attempt changed while verification was running. Please check the order again.",
      });
    }
    console.error("Verify payment error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to verify payment for this order.",
    });
  }
});


function verifyPaystackWebhookSignature(rawBody: Buffer, headers: {
  modern?: string;
  legacy?: string;
}): boolean {
  const webhookSecret = process.env.PAYSTACK_WEBHOOK_SECRET;
  if (headers.modern && webhookSecret) {
    let timestamp: number | null = null;
    const signatures: string[] = [];

    for (const part of headers.modern.split(",")) {
      const separator = part.indexOf("=");
      if (separator < 0) continue;
      const key = part.slice(0, separator).trim();
      const value = part.slice(separator + 1).trim();

      if (key === "t") {
        if (timestamp !== null || !/^[0-9]+$/.test(value)) return false;
        timestamp = Number(value);
      } else if (key === "v1") {
        const colon = value.indexOf(":");
        if (colon >= 0) signatures.push(value.slice(colon + 1));
      }
    }

    const now = Math.floor(Date.now() / 1000);
    if (timestamp === null || Math.abs(now - timestamp) > 300) return false;

    const expected = createHmac("sha512", webhookSecret)
      .update(String(timestamp))
      .update(".")
      .update(rawBody)
      .digest();

    return signatures.some((signature) => {
      if (!/^[0-9a-f]{128}$/.test(signature)) return false;
      return timingSafeEqual(expected, Buffer.from(signature, "hex"));
    });
  }

  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (headers.legacy && secretKey && /^[0-9a-f]{128}$/.test(headers.legacy)) {
    const expected = createHmac("sha512", secretKey).update(rawBody).digest();
    return timingSafeEqual(expected, Buffer.from(headers.legacy, "hex"));
  }

  return false;
}

router.post("/webhook", async (req, res) => {
  const rawBody = req.body;
  if (!Buffer.isBuffer(rawBody) || rawBody.length === 0 || rawBody.length > 1024 * 1024) {
    return res.status(400).send("Invalid webhook body");
  }

  const validSignature = verifyPaystackWebhookSignature(rawBody, {
    modern: req.get("paystack-signature") ?? undefined,
    legacy: req.get("x-paystack-signature") ?? undefined,
  });

  if (!validSignature) {
    return res.status(401).send("Invalid webhook signature");
  }

  let event: unknown;
  try {
    event = JSON.parse(rawBody.toString("utf8"));
  } catch {
    return res.status(400).send("Invalid webhook JSON");
  }

  if (!isObject(event) || typeof event.event !== "string" || !isObject(event.data)) {
    return res.status(400).send("Invalid webhook event");
  }

  const eventType = event.event;
  const data = event.data;
  const reference = typeof data.reference === "string" ? data.reference : null;
  const providerId = data.id === undefined || data.id === null ? null : String(data.id);
  const eventIdentity = providerId || reference || createHash("sha256").update(rawBody).digest("hex");
  const eventKey = `${eventType}:${eventIdentity}`;

  try {
    const savedEvent = await prisma.paymentWebhookEvent.upsert({
      where: { provider_eventKey: { provider: "PAYSTACK", eventKey } },
      create: {
        provider: "PAYSTACK",
        eventKey,
        eventType,
        reference,
        payload: event as never,
        signatureVerified: true,
        processingStatus: "RECEIVED",
      },
      update: {},
      select: { id: true, processingStatus: true },
    });

    if (savedEvent.processingStatus === "PROCESSED") {
      return res.sendStatus(200);
    }

    if (eventType !== "charge.success") {
      await prisma.paymentWebhookEvent.update({
        where: { id: savedEvent.id },
        data: { processingStatus: "PROCESSED", processedAt: new Date(), failureMessage: null },
      });
      return res.sendStatus(200);
    }

    if (!reference || !process.env.PAYSTACK_SECRET_KEY) {
      await prisma.paymentWebhookEvent.update({
        where: { id: savedEvent.id },
        data: { processingStatus: "FAILED", failureMessage: "Missing transaction reference or provider secret." },
      });
      return res.sendStatus(200);
    }

    const attempt = await prisma.paymentAttempt.findFirst({
      where: { reference, provider: "PAYSTACK" },
      include: { order: { select: { id: true, total: true, currency: true, paymentStatus: true } } },
    });

    if (!attempt) {
      await prisma.paymentWebhookEvent.update({
        where: { id: savedEvent.id },
        data: { processingStatus: "FAILED", failureMessage: "No matching payment attempt was found." },
      });
      return res.sendStatus(200);
    }

    const providerResponse = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(15000),
      }
    );

    const providerPayload: unknown = await providerResponse.json();
    if (!providerResponse.ok || !isObject(providerPayload) || providerPayload.status !== true || !isObject(providerPayload.data)) {
      throw new Error("Paystack transaction verification was unavailable.");
    }

    const verified = providerPayload.data;
    const expectedAmount = toMinorUnits(attempt.amount);
    const orderAmount = toMinorUnits(attempt.order.total);
    if (
      verified.reference !== reference ||
      verified.status !== "success" ||
      typeof verified.amount !== "number" ||
      expectedAmount === null ||
      orderAmount === null ||
      expectedAmount !== orderAmount ||
      verified.amount !== expectedAmount ||
      verified.currency !== "USD" ||
      attempt.currency !== "USD" ||
      attempt.order.currency !== "USD"
    ) {
      await prisma.paymentWebhookEvent.update({
        where: { id: savedEvent.id },
        data: { processingStatus: "FAILED", failureMessage: "Verified provider transaction did not match the saved order amount, currency, or reference." },
      });
      return res.sendStatus(200);
    }

    const transactionId = verified.id === undefined || verified.id === null ? null : String(verified.id);
    const paidAt = typeof verified.paid_at === "string" ? new Date(verified.paid_at) : new Date();
    if (Number.isNaN(paidAt.getTime())) {
      throw new Error("Paystack returned an invalid payment timestamp.");
    }

    await prisma.$transaction(async (transaction) => {
      // Lock the attempt row to serialize webhook delivery with browser verification.
      await transaction.$queryRaw`SELECT "id" FROM "PaymentAttempt" WHERE "id" = ${attempt.id} FOR UPDATE`;
      const latestAttempt = await transaction.paymentAttempt.findUnique({ where: { id: attempt.id } });
      const latestOrder = await transaction.order.findUnique({ where: { id: attempt.orderId } });

      if (!latestAttempt || !latestOrder) throw new Error("Payment records disappeared during webhook processing.");

      if (latestAttempt.status !== "SUCCEEDED") {
        if (latestAttempt.status !== "PENDING") {
          await transaction.paymentAttempt.update({
            where: { id: latestAttempt.id },
            data: {
              status: "SUCCEEDED",
              providerTransactionId: transactionId,
              paidAt,
              failureMessage: "Provider confirmed payment after the attempt was no longer pending. Manual review is required.",
            },
          });
          await transaction.order.update({
            where: { id: latestOrder.id },
            data: { paymentStatus: "DISPUTED" },
          });
        } else {
          const reservation = await transaction.stockReservation.findUnique({
            where: { orderId: latestOrder.id },
            select: { id: true, status: true, expiresAt: true },
          });
          const canCommit = reservation?.status === "ACTIVE" && reservation.expiresAt > new Date();

          if (!reservation || !canCommit || !(await commitStockReservation(transaction, reservation.id))) {
            await transaction.paymentAttempt.update({
              where: { id: latestAttempt.id },
              data: {
                status: "SUCCEEDED",
                providerTransactionId: transactionId,
                paidAt,
                failureMessage: "Provider confirmed payment but the stock reservation was unavailable or expired. Manual review is required.",
              },
            });
            await transaction.order.update({
              where: { id: latestOrder.id },
              data: { paymentStatus: "DISPUTED" },
            });
          } else {
            await transaction.paymentAttempt.update({
              where: { id: latestAttempt.id },
              data: { status: "SUCCEEDED", providerTransactionId: transactionId, paidAt, failureMessage: null },
            });
            await transaction.order.update({
              where: { id: latestOrder.id },
              data: { paymentStatus: "PAID" },
            });
          }
        }
      }

      await transaction.paymentWebhookEvent.update({
        where: { id: savedEvent.id },
        data: {
          processingStatus: "PROCESSED",
          processedAt: new Date(),
          orderId: latestOrder.id,
          paymentAttemptId: latestAttempt.id,
          failureMessage: null,
        },
      });
    });

    return res.sendStatus(200);
  } catch (error) {
    console.error("Paystack webhook processing error:", error);
    try {
      await prisma.paymentWebhookEvent.update({
        where: { provider_eventKey: { provider: "PAYSTACK", eventKey } },
        data: {
          processingStatus: "FAILED",
          failureMessage: error instanceof Error ? error.message.slice(0, 500) : "Webhook processing failed.",
        },
      });
    } catch (recordError) {
      console.error("Unable to record webhook processing failure:", recordError);
    }
    return res.sendStatus(500);
  }
});

export default router;

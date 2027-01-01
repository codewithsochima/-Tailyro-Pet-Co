import { Prisma } from "../../generated/prisma/client.js";

export type StockReservationItemInput = {
  productVariantId: string;
  quantity: number;
};

const RESERVATION_ERRORS = {
  insufficientStock: "INSUFFICIENT_STOCK",
  alreadyCommitted: "RESERVATION_ALREADY_COMMITTED",
  mismatch: "RESERVATION_ITEMS_MISMATCH",
} as const;

/**
 * Holds the requested stock for an order.
 * Call this inside the same database transaction that starts a payment attempt.
 * Stock is reduced now and restored if the active reservation is released.
 */
export async function reserveStockForOrder(
  transaction: Prisma.TransactionClient,
  orderId: string,
  items: StockReservationItemInput[],
  expiresAt: Date,
): Promise<{ id: string; expiresAt: Date }> {
  if (items.length === 0) {
    throw new Error("A stock reservation must contain at least one item.");
  }

  const existing = await transaction.stockReservation.findUnique({
    where: { orderId },
    include: { items: true },
  });

  const requested = [...items].sort((a, b) =>
    a.productVariantId.localeCompare(b.productVariantId)
  );

  if (existing?.status === "COMMITTED") {
    throw new Error(RESERVATION_ERRORS.alreadyCommitted);
  }

  if (existing?.status === "ACTIVE" && existing.expiresAt > new Date()) {
    const saved = [...existing.items]
      .map((item) => ({
        productVariantId: item.productVariantId,
        quantity: item.quantity,
      }))
      .sort((a, b) => a.productVariantId.localeCompare(b.productVariantId));

    const matches =
      saved.length === requested.length &&
      saved.every(
        (item, index) =>
          item.productVariantId === requested[index].productVariantId &&
          item.quantity === requested[index].quantity
      );

    if (!matches) {
      throw new Error(RESERVATION_ERRORS.mismatch);
    }

    return { id: existing.id, expiresAt: existing.expiresAt };
  }

  if (existing?.status === "ACTIVE") {
    await releaseStockReservation(transaction, existing.id, "EXPIRED");
  }

  for (const item of requested) {
    const changed = await transaction.productVariant.updateMany({
      where: {
        id: item.productVariantId,
        isActive: true,
        stockQuantity: { gte: item.quantity },
      },
      data: {
        stockQuantity: { decrement: item.quantity },
      },
    });

    if (changed.count !== 1) {
      throw new Error(RESERVATION_ERRORS.insufficientStock);
    }
  }

  if (existing) {
    await transaction.stockReservationItem.deleteMany({
      where: { reservationId: existing.id },
    });

    const reservation = await transaction.stockReservation.update({
      where: { id: existing.id },
      data: {
        status: "ACTIVE",
        expiresAt,
        committedAt: null,
        releasedAt: null,
        items: {
          create: requested,
        },
      },
      select: { id: true, expiresAt: true },
    });

    return reservation;
  }

  return transaction.stockReservation.create({
    data: {
      orderId,
      expiresAt,
      items: {
        create: requested,
      },
    },
    select: { id: true, expiresAt: true },
  });
}

/**
 * Restores held stock once. The status change and stock restore must share
 * one database transaction so repeated calls cannot restore stock twice.
 */
export async function releaseStockReservation(
  transaction: Prisma.TransactionClient,
  reservationId: string,
  finalStatus: "RELEASED" | "EXPIRED" = "RELEASED",
): Promise<boolean> {
  const reservation = await transaction.stockReservation.findUnique({
    where: { id: reservationId },
    include: { items: true },
  });

  if (!reservation || reservation.status !== "ACTIVE") {
    return false;
  }

  const changed = await transaction.stockReservation.updateMany({
    where: {
      id: reservationId,
      status: "ACTIVE",
    },
    data: {
      status: finalStatus,
      releasedAt: new Date(),
    },
  });

  if (changed.count !== 1) {
    return false;
  }

  for (const item of reservation.items) {
    await transaction.productVariant.update({
      where: { id: item.productVariantId },
      data: {
        stockQuantity: { increment: item.quantity },
      },
    });
  }

  return true;
}

/**
 * Marks a valid active reservation as used after payment is verified.
 * Stock was already reduced when the reservation was made.
 */
export async function commitStockReservation(
  transaction: Prisma.TransactionClient,
  reservationId: string,
  now = new Date(),
): Promise<boolean> {
  const changed = await transaction.stockReservation.updateMany({
    where: {
      id: reservationId,
      status: "ACTIVE",
      expiresAt: { gt: now },
    },
    data: {
      status: "COMMITTED",
      committedAt: now,
    },
  });

  return changed.count === 1;
}

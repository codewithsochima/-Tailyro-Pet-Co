import { prisma } from "./prisma.js";
import { releaseStockReservation } from "./stockReservation.js";

const DEFAULT_BATCH_SIZE = 100;

export type StockReservationExpiryResult = {
  checked: number;
  expired: number;
  skipped: number;
  failed: number;
};

/**
 * Finds expired ACTIVE reservations and restores their stock.
 *
 * The reservation status change and stock restoration happen in one
 * transaction. releaseStockReservation uses a conditional ACTIVE -> EXPIRED
 * update, so multiple backend instances cannot restore the same reservation
 * twice.
 *
 * A reservation is not released if the order or any payment attempt is
 * already recorded as paid/successful. A provider payment that arrives after
 * expiry still needs the later verification/webhook flow to be handled as a
 * late payment; this worker does not claim that an expired checkout was
 * definitely unpaid.
 */
export async function expireDueStockReservations(
  now = new Date(),
  batchSize = DEFAULT_BATCH_SIZE,
): Promise<StockReservationExpiryResult> {
  const dueReservations = await prisma.stockReservation.findMany({
    where: {
      status: "ACTIVE",
      expiresAt: { lte: now },
    },
    orderBy: { expiresAt: "asc" },
    take: Math.max(1, Math.min(batchSize, 500)),
    select: { id: true },
  });

  const result: StockReservationExpiryResult = {
    checked: dueReservations.length,
    expired: 0,
    skipped: 0,
    failed: 0,
  };

  for (const candidate of dueReservations) {
    try {
      const released = await prisma.$transaction(async (transaction) => {
        const reservation = await transaction.stockReservation.findUnique({
          where: { id: candidate.id },
          select: {
            id: true,
            orderId: true,
            status: true,
            expiresAt: true,
            order: {
              select: {
                paymentStatus: true,
              },
            },
          },
        });

        if (
          !reservation ||
          reservation.status !== "ACTIVE" ||
          reservation.expiresAt > now
        ) {
          return false;
        }

        if (reservation.order.paymentStatus === "PAID") {
          return false;
        }

        const successfulAttempt = await transaction.paymentAttempt.findFirst({
          where: {
            orderId: reservation.orderId,
            status: "SUCCEEDED",
          },
          select: { id: true },
        });

        if (successfulAttempt) {
          return false;
        }

        await transaction.paymentAttempt.updateMany({
          where: {
            orderId: reservation.orderId,
            status: "PENDING",
            expiresAt: { lte: now },
          },
          data: {
            status: "EXPIRED",
            failureMessage: "The payment attempt expired before completion.",
          },
        });

        return releaseStockReservation(
          transaction,
          reservation.id,
          "EXPIRED",
        );
      });

      if (released) {
        result.expired += 1;
      } else {
        result.skipped += 1;
      }
    } catch (error) {
      result.failed += 1;
      console.error(
        `Failed to expire stock reservation ${candidate.id}:`,
        error,
      );
    }
  }

  return result;
}

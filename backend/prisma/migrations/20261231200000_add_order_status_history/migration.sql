CREATE TABLE "OrderStatusHistory" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "fromStatus" "OrderStatus" NOT NULL,
    "toStatus" "OrderStatus" NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderStatusHistory_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "OrderStatusHistory_orderId_createdAt_idx"
    ON "OrderStatusHistory"("orderId", "createdAt");

CREATE INDEX "OrderStatusHistory_adminId_idx"
    ON "OrderStatusHistory"("adminId");

ALTER TABLE "OrderStatusHistory"
    ADD CONSTRAINT "OrderStatusHistory_orderId_fkey"
    FOREIGN KEY ("orderId") REFERENCES "Order"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "OrderStatusHistory"
    ADD CONSTRAINT "OrderStatusHistory_adminId_fkey"
    FOREIGN KEY ("adminId") REFERENCES "AdminUser"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

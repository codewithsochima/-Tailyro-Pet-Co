-- Store only a hash of the private guest checkout capability.
ALTER TABLE "Order"
ADD COLUMN "checkoutTokenHash" TEXT;

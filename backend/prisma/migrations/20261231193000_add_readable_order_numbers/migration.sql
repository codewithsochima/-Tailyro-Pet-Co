CREATE TABLE "OrderNumberCounter" (
    "dateKey" TEXT NOT NULL,
    "lastNumber" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderNumberCounter_pkey" PRIMARY KEY ("dateKey")
);

WITH numbered_orders AS (
    SELECT
        "id",
        TO_CHAR("createdAt" AT TIME ZONE 'UTC', 'YYYYMMDD') AS "dateKey",
        ROW_NUMBER() OVER (
            PARTITION BY TO_CHAR("createdAt" AT TIME ZONE 'UTC', 'YYYYMMDD')
            ORDER BY "createdAt" ASC, "id" ASC
        ) AS "sequenceNumber"
    FROM "Order"
)
UPDATE "Order" AS orders
SET "orderNumber" =
    'TLY-' || numbered_orders."dateKey" || '-' ||
    LPAD(numbered_orders."sequenceNumber"::TEXT, 4, '0')
FROM numbered_orders
WHERE orders."id" = numbered_orders."id";

INSERT INTO "OrderNumberCounter" ("dateKey", "lastNumber", "updatedAt")
SELECT
    TO_CHAR("createdAt" AT TIME ZONE 'UTC', 'YYYYMMDD'),
    COUNT(*)::INTEGER,
    CURRENT_TIMESTAMP
FROM "Order"
GROUP BY TO_CHAR("createdAt" AT TIME ZONE 'UTC', 'YYYYMMDD')
ON CONFLICT ("dateKey") DO UPDATE
SET "lastNumber" = EXCLUDED."lastNumber",
    "updatedAt" = CURRENT_TIMESTAMP;

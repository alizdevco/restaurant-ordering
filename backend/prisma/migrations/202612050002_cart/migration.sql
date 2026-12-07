-- CreateTable
CREATE TABLE "Cart" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT,
    "version" INTEGER NOT NULL DEFAULT 0,
    "draft" JSONB NOT NULL DEFAULT '{}',
    "review" JSONB,

    CONSTRAINT "Cart_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CartLot" (
    "id" SERIAL NOT NULL,
    "cartId" TEXT NOT NULL,
    "optionId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "original" INTEGER NOT NULL,
    "accepted" INTEGER NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CartLot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PurchaseProfile" (
    "userId" TEXT NOT NULL,
    "details" JSONB NOT NULL,

    CONSTRAINT "PurchaseProfile_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "Neighborhood" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "covered" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Neighborhood_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeliveryPolicy" (
    "id" INTEGER NOT NULL,
    "fee" INTEGER NOT NULL,
    "manualOpen" BOOLEAN,
    "pickup" BOOLEAN NOT NULL DEFAULT true,
    "courier" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "DeliveryPolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OpeningHours" (
    "weekday" INTEGER NOT NULL,
    "startMinute" INTEGER NOT NULL,
    "endMinute" INTEGER NOT NULL,

    CONSTRAINT "OpeningHours_pkey" PRIMARY KEY ("weekday")
);

-- CreateIndex
CREATE INDEX "CartLot_cartId_optionId_idx" ON "CartLot"("cartId", "optionId");

-- AddForeignKey
ALTER TABLE "CartLot" ADD CONSTRAINT "CartLot_cartId_fkey" FOREIGN KEY ("cartId") REFERENCES "Cart"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CartLot" ADD CONSTRAINT "CartLot_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES "MenuOption"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Cart" ADD FOREIGN KEY ("ownerId") REFERENCES "User"(id);
ALTER TABLE "PurchaseProfile" ADD FOREIGN KEY ("userId") REFERENCES "User"(id);
ALTER TABLE "CartLot" ADD CHECK (quantity > 0 AND original > 0 AND accepted > 0);
ALTER TABLE "DeliveryPolicy" ADD CHECK (fee >= 0);
ALTER TABLE "OpeningHours" ADD CHECK (weekday BETWEEN 0 AND 6 AND "startMinute" >= 0 AND "endMinute" <= 1440 AND "startMinute" < "endMinute");
INSERT INTO "DeliveryPolicy" (id,fee) VALUES (1,30000);
INSERT INTO "OpeningHours" SELECT day,0,1440 FROM generate_series(0,6) AS day;
INSERT INTO "Neighborhood" (id,name) VALUES ('central','مرکز'),('north','شمال');


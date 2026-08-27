-- DropIndex
DROP INDEX "Pricing_propertyId_date_duration_idx";

-- CreateIndex
CREATE UNIQUE INDEX "Pricing_propertyId_date_duration_isPackage_key" ON "Pricing"("propertyId", "date", "duration", "isPackage");


-- AlterEnum
BEGIN;
CREATE TYPE "TaxonomyKind_new" AS ENUM ('AMENITY', 'POOL_FEATURE', 'FEATURE');
ALTER TABLE "Taxonomy" ALTER COLUMN "kind" TYPE "TaxonomyKind_new" USING ("kind"::text::"TaxonomyKind_new");
ALTER TYPE "TaxonomyKind" RENAME TO "TaxonomyKind_old";
ALTER TYPE "TaxonomyKind_new" RENAME TO "TaxonomyKind";
DROP TYPE "TaxonomyKind_old";
COMMIT;

-- AlterTable
ALTER TABLE "Property" ADD COLUMN     "propertyTypeId" TEXT;

-- CreateTable
CREATE TABLE "PropertyType" (
    "id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "subType" TEXT,
    "tier" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PropertyType_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PropertyType_category_subType_tier_key" ON "PropertyType"("category", "subType", "tier");

-- CreateIndex
CREATE INDEX "Property_propertyTypeId_idx" ON "Property"("propertyTypeId");

-- AddForeignKey
ALTER TABLE "Property" ADD CONSTRAINT "Property_propertyTypeId_fkey" FOREIGN KEY ("propertyTypeId") REFERENCES "PropertyType"("id") ON DELETE SET NULL ON UPDATE CASCADE;


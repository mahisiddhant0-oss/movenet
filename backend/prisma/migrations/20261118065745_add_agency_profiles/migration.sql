-- CreateEnum
CREATE TYPE "AgencyVerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');

-- CreateTable
CREATE TABLE "agencies" (
    "id" UUID NOT NULL,
    "owner_user_id" UUID NOT NULL,
    "business_name" VARCHAR(160) NOT NULL,
    "contact_phone" VARCHAR(25) NOT NULL,
    "description" VARCHAR(1000),
    "verification_status" "AgencyVerificationStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "agencies_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "agencies_owner_user_id_key" ON "agencies"("owner_user_id");

-- CreateIndex
CREATE INDEX "agencies_verification_status_idx" ON "agencies"("verification_status");

-- AddForeignKey
ALTER TABLE "agencies" ADD CONSTRAINT "agencies_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

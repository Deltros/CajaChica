-- CreateEnum
CREATE TYPE "InstallmentPlanStatus" AS ENUM ('ACTIVE', 'PENDING');

-- AlterTable
ALTER TABLE "InstallmentPlan" ADD COLUMN "status" "InstallmentPlanStatus" NOT NULL DEFAULT 'ACTIVE';

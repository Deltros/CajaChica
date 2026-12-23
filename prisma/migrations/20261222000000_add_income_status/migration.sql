-- CreateEnum
CREATE TYPE "IncomeStatus" AS ENUM ('RECEIVED', 'PENDING');

-- AlterTable
ALTER TABLE "Income" ADD COLUMN "status" "IncomeStatus" NOT NULL DEFAULT 'RECEIVED';

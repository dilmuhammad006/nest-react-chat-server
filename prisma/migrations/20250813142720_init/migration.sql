-- CreateEnum
CREATE TYPE "public"."messsageType" AS ENUM ('Own', 'Join', 'Other');

-- AlterTable
ALTER TABLE "public"."message" ADD COLUMN     "type" "public"."messsageType" NOT NULL DEFAULT 'Own';

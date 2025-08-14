/*
  Warnings:

  - The values [Own] on the enum `messsageType` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "public"."messsageType_new" AS ENUM ('Join', 'Other');
ALTER TABLE "public"."message" ALTER COLUMN "type" DROP DEFAULT;
ALTER TABLE "public"."message" ALTER COLUMN "type" TYPE "public"."messsageType_new" USING ("type"::text::"public"."messsageType_new");
ALTER TYPE "public"."messsageType" RENAME TO "messsageType_old";
ALTER TYPE "public"."messsageType_new" RENAME TO "messsageType";
DROP TYPE "public"."messsageType_old";
ALTER TABLE "public"."message" ALTER COLUMN "type" SET DEFAULT 'Other';
COMMIT;

-- AlterTable
ALTER TABLE "public"."message" ALTER COLUMN "type" SET DEFAULT 'Other';

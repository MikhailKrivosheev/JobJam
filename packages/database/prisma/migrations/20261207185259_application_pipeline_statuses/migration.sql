-- CreateEnum
CREATE TYPE "SubmissionState" AS ENUM ('draft', 'queued', 'submitted', 'failed');

-- AlterEnum
BEGIN;
CREATE TYPE "ApplicationStatus_new" AS ENUM ('discovered', 'saved', 'ready_to_apply', 'applied', 'viewed', 'responded', 'interview', 'offer', 'rejected', 'withdrawn');
ALTER TABLE "public"."Application" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Application" ALTER COLUMN "status" TYPE "ApplicationStatus_new" USING ("status"::text::"ApplicationStatus_new");
ALTER TABLE "ApplicationStatusHistory" ALTER COLUMN "fromStatus" TYPE "ApplicationStatus_new" USING ("fromStatus"::text::"ApplicationStatus_new");
ALTER TABLE "ApplicationStatusHistory" ALTER COLUMN "toStatus" TYPE "ApplicationStatus_new" USING ("toStatus"::text::"ApplicationStatus_new");
ALTER TYPE "ApplicationStatus" RENAME TO "ApplicationStatus_old";
ALTER TYPE "ApplicationStatus_new" RENAME TO "ApplicationStatus";
DROP TYPE "public"."ApplicationStatus_old";
ALTER TABLE "Application" ALTER COLUMN "status" SET DEFAULT 'discovered';
COMMIT;

-- AlterTable
ALTER TABLE "Application" ADD COLUMN     "submissionState" "SubmissionState",
ALTER COLUMN "status" SET DEFAULT 'discovered';


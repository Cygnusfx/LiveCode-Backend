-- AlterTable
ALTER TABLE "documents" ALTER COLUMN "title" SET DEFAULT 'Untitled';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "avatarUrl" TEXT;

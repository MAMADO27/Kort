-- AlterTable
ALTER TABLE "refresh_tokens" ADD COLUMN     "last_used_at" TIMESTAMP(3),
ADD COLUMN     "replaced_by_token_id" UUID;

-- AlterTable
ALTER TABLE "urls" ADD COLUMN     "userid" UUID;

-- CreateIndex
CREATE INDEX "refresh_tokens_expires_at_idx" ON "refresh_tokens"("expires_at");

-- CreateIndex
CREATE INDEX "urls_userid_id_idx" ON "urls"("userid", "id");

-- AddForeignKey
ALTER TABLE "urls" ADD CONSTRAINT "urls_userid_fkey" FOREIGN KEY ("userid") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "AuthLimitEvent" (
  "id" BIGSERIAL PRIMARY KEY,
  "bucket" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "AuthLimitEvent_bucket_expiresAt_idx" ON "AuthLimitEvent" ("bucket", "expiresAt");
CREATE INDEX "AuthLimitEvent_expiresAt_idx" ON "AuthLimitEvent" ("expiresAt");

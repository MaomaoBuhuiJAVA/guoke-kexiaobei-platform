BEGIN;
CREATE TABLE IF NOT EXISTS "SiteErrorReport" (
  "id" UUID PRIMARY KEY,
  "traceId" UUID NOT NULL,
  "feature" TEXT NOT NULL,
  "stage" TEXT NOT NULL,
  "issue" TEXT NOT NULL,
  "actions" TEXT[] NOT NULL CHECK (cardinality("actions") <= 6),
  "status" INTEGER CHECK ("status" BETWEEN 400 AND 599),
  "line" INTEGER CHECK ("line" BETWEEN 1 AND 1000000),
  "column" INTEGER CHECK ("column" BETWEEN 1 AND 1000000),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "SiteErrorReport_createdAt_idx" ON "SiteErrorReport"("createdAt");
CREATE INDEX IF NOT EXISTS "SiteErrorReport_group_idx" ON "SiteErrorReport"("feature", "stage", "issue", "createdAt", "id");
DO $$
DECLARE app_owner TEXT;
BEGIN
  SELECT tableowner INTO STRICT app_owner FROM pg_tables WHERE schemaname = 'public' AND tablename = 'User';
  EXECUTE format('ALTER TABLE "SiteErrorReport" OWNER TO %I', app_owner);
END $$;
COMMIT;

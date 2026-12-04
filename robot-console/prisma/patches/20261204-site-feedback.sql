BEGIN;
CREATE TABLE IF NOT EXISTS "SiteFeedback" (
  "id" UUID PRIMARY KEY,
  "message" TEXT NOT NULL CHECK (char_length(btrim("message")) BETWEEN 1 AND 1000),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "SiteFeedback_createdAt_id_idx" ON "SiteFeedback"("createdAt", "id");
DO $$
DECLARE app_owner TEXT;
BEGIN
  SELECT tableowner INTO STRICT app_owner FROM pg_tables WHERE schemaname = 'public' AND tablename = 'User';
  EXECUTE format('ALTER TABLE "SiteFeedback" OWNER TO %I', app_owner);
END $$;
COMMIT;

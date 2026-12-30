BEGIN;
CREATE TABLE IF NOT EXISTS "LoginLog" (
  "id" SERIAL PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "loggedInAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "method" VARCHAR(16)
);
CREATE INDEX IF NOT EXISTS "LoginLog_loggedInAt_id_idx" ON "LoginLog" ("loggedInAt", "id");
CREATE INDEX IF NOT EXISTS "LoginLog_userId_idx" ON "LoginLog" ("userId");

-- Prisma 将旧的无时区时间按 UTC 写入。旧系统仅保留每个账号的最后一次登录。
INSERT INTO "LoginLog" ("userId", "loggedInAt", "method")
SELECT u.id, u."lastLoginAt" AT TIME ZONE 'UTC', u."lastLoginMethod"
FROM "User" u
WHERE u."lastLoginAt" IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM "LoginLog" l WHERE l."userId" = u.id);
COMMIT;

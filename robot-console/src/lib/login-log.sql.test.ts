import {readFile} from "node:fs/promises";
import {PGlite} from "@electric-sql/pglite";
import {expect, it} from "vitest";

it("backfills only known UTC login times once and keeps subsequent events", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      SET TIME ZONE 'Asia/Shanghai';
      CREATE TABLE "User" (id TEXT PRIMARY KEY, "lastLoginAt" TIMESTAMP(3), "lastLoginMethod" VARCHAR(16));
      INSERT INTO "User" VALUES ('a','2026-12-29 16:01:02.123','sms'), ('b',NULL,NULL);
    `);
    const patch = await readFile(new URL("../../prisma/patches/20261230-login-logs.sql", import.meta.url), "utf8");
    await db.exec(patch);
    await db.exec(patch);
    const logs = () => db.query('SELECT "userId", "loggedInAt", method FROM "LoginLog" ORDER BY id');
    expect((await logs()).rows).toEqual([{userId: "a", loggedInAt: new Date("2026-12-29T16:01:02.123Z"), method: "sms"}]);
    await db.exec(`INSERT INTO "LoginLog" ("userId",method) VALUES ('a','password'), ('a','sms');`);
    expect((await logs()).rows).toHaveLength(3);
    await db.exec(`DELETE FROM "User" WHERE id='a';`);
    expect((await logs()).rows).toHaveLength(0);
  } finally {
    await db.close();
  }
}, 15000);

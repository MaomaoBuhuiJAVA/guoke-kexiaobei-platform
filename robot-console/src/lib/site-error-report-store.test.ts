import {readFile} from "node:fs/promises";
import {PGlite} from "@electric-sql/pglite";
import {expect,it,vi} from "vitest";
vi.mock("./prisma", () => ({prisma:{siteErrorReport:{createMany:vi.fn()}}}));
import {prisma} from "./prisma";
import {saveSiteErrorReport,siteErrorGroupQuery} from "./site-error-report-store";

it("inserts by event ID without incrementing an existing event", async () => {
  const report = {id:crypto.randomUUID(),traceId:crypto.randomUUID(),feature:"runtime",stage:"script",issue:"type_error",actions:["lab_open"],location:{line:2,column:3}} as const;
  await saveSiteErrorReport({...report,actions:[...report.actions]});
  expect(prisma.siteErrorReport.createMany).toHaveBeenCalledWith({skipDuplicates:true,data:[{id:report.id,traceId:report.traceId,feature:"runtime",stage:"script",issue:"type_error",actions:["lab_open"],line:2,column:3}]});
});
it("merges only identical groups, uses the newest event, and excludes/prunes expired reports", async () => {
  const db = new PGlite();
  try {
    await db.exec(`CREATE TABLE "User" (id integer); CREATE TABLE "SiteFeedback" (message text); INSERT INTO "SiteFeedback" VALUES ('普通建议');`);
    await db.exec(await readFile(new URL("../../prisma/patches/20261210-site-error-reports.sql",import.meta.url),"utf8"));
    const insert = async (id:string, date:string, stage:string, issue:string, action:string) => db.query(
      `INSERT INTO "SiteErrorReport" ("id","traceId","feature","stage","issue","actions","createdAt") VALUES ($1,$1,'auth',$2,$3,ARRAY[$4],$5) ON CONFLICT DO NOTHING`,
      [id,stage,issue,action,date]);
    const now = new Date();
    const id = crypto.randomUUID();
    const older = new Date(now.getTime()-1000).toISOString();
    const expired = new Date(now.getTime()-31*86400000).toISOString();
    await insert(id, now.toISOString(), "request", "server", "login_submit");
    await insert(id, now.toISOString(), "request", "server", "account_submit");
    await insert(crypto.randomUUID(), older, "request", "server", "auth_open");
    await insert(crypto.randomUUID(), older, "credentials", "server", "auth_open");
    await insert(crypto.randomUUID(), older, "request", "timeout", "auth_open");
    await insert(crypto.randomUUID(), expired, "request", "server", "auth_open");
    const count = async () => (await db.query<{n:number}>(`SELECT count(*)::int AS n FROM "SiteErrorReport"`)).rows[0].n;
    expect(await count()).toBe(5);
    const query = siteErrorGroupQuery(0,10,now);
    const rows = (await db.query(query.text,query.values)).rows;
    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({id,count:2,actions:["login_submit"]});
    const pageTwo = siteErrorGroupQuery(1,1,now);
    expect((await db.query(pageTwo.text,pageTwo.values)).rows).toEqual(rows.slice(1,2));
    await db.exec(await readFile(new URL("../../prisma/maintenance/prune-site-error-reports.sql",import.meta.url),"utf8"));
    expect(await count()).toBe(4);
    expect((await db.query(`SELECT * FROM "SiteFeedback"`)).rows).toEqual([{message:"普通建议"}]);
  } finally {await db.close();}
});

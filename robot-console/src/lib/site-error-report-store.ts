import {Prisma} from "@prisma/client";
import {prisma} from "./prisma";
import {reportRetentionStart,type ErrorReport} from "./site-error-report";

export async function saveSiteErrorReport(report: ErrorReport) {
  const {location,...fields} = report;
  await prisma.siteErrorReport.createMany({data:[{...fields,line:location?.line,column:location?.column}],skipDuplicates:true});
}

type ReportGroup = Omit<ErrorReport,"actions"|"location"|"status"> & {
  actions: ErrorReport["actions"]; status:number|null; line:number|null; column:number|null; createdAt:Date; count:number;
};

export function siteErrorGroupQuery(skip: number, take: number, now = new Date()) {
  return Prisma.sql`
    SELECT "id", "traceId", "feature", "stage", "issue", "actions", "status", "line", "column", "createdAt", "count"
    FROM (
      SELECT *, (COUNT(*) OVER fault)::int AS "count",
        row_number() OVER (fault ORDER BY "createdAt" DESC, "id" DESC) AS position
      FROM "SiteErrorReport" WHERE "createdAt" >= ${reportRetentionStart(now)}
      WINDOW fault AS (PARTITION BY "feature", "stage", "issue")
    ) grouped WHERE position = 1
    ORDER BY "createdAt" DESC, "id" DESC OFFSET ${skip} LIMIT ${take}`;
}

export function listSiteErrorGroups(skip: number, take: number) {
  return prisma.$queryRaw<ReportGroup[]>(siteErrorGroupQuery(skip,take));
}

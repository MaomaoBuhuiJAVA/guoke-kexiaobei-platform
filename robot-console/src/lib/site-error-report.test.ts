import {describe, expect, it} from "vitest";
import {parseErrorReport, reportRetentionStart, siteRuntimeLocation} from "./site-error-report";

export const example = {id:"08f9298a-6a08-46d4-a79d-d52c1f7a6e52", traceId:"172a2862-32e8-4cfd-9388-b8abb972c89b", feature:"auth", stage:"request", issue:"server", status:503, actions:["auth_open","login_submit"]};

describe("site error report projection", () => {
  it("accepts only the allowlisted operation schema", () => {
    expect(parseErrorReport(example)).toEqual(example);
    for (const payload of [{...example,password:"test"}, {...example,actions:["auth_open","13912345678"]}, {...example,feature:"/auth?phone=13912345678"}, {...example,stage:"play"}, {...example,status:200}, {...example,location:{line:1,column:5}}, {...example,issue:"__proto__"}]) expect(parseErrorReport(payload)).toBeNull();
  });
  it("only extracts sanitized first-party Next bundle positions", () => {
    const origin = "https://guokeey.cn";
    expect(siteRuntimeLocation(`${origin}/_next/static/chunks/03abc123.js`,origin,12,5)).toEqual({line:12,column:5});
    expect(siteRuntimeLocation(`${origin}/_next/static/chunks/03abc123.js?secret=123`,origin,12,5)).toBeUndefined();
    expect(siteRuntimeLocation("https://evil.invalid/_next/static/chunks/03abc123.js",origin,12,5)).toBeUndefined();
    expect(reportRetentionStart(new Date("2026-12-10T00:00:00Z")).toISOString()).toBe("2026-11-10T00:00:00.000Z");
  });
});

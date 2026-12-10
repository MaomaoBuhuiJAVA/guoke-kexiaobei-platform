import {beforeEach, expect, it, vi} from "vitest";
vi.mock("@/lib/site-error-report-store", () => ({saveSiteErrorReport: vi.fn()}));
import {saveSiteErrorReport} from "@/lib/site-error-report-store";
import {POST} from "./route";
const report = {id:"08f9298a-6a08-46d4-a79d-d52c1f7a6e52", traceId:"172a2862-32e8-4cfd-9388-b8abb972c89b", feature:"auth", stage:"request", issue:"server", status:503, actions:["login_submit"]};
const request = (body: unknown, ip = "203.0.113.1", origin = "https://guokeey.cn") => new Request("https://guokeey.cn/api/site-error-reports", {method:"POST", headers:{origin,"content-type":"application/json", "x-real-ip":ip}, body:JSON.stringify(body)});
beforeEach(() => vi.mocked(saveSiteErrorReport).mockResolvedValue(undefined));
it("confirms only after an anonymous report reaches the store", async () => {
  const response = await POST(request(report));
  expect(response.status).toBe(201);
  expect(await response.json()).toEqual({ok:true});
  expect(saveSiteErrorReport).toHaveBeenCalledWith(report);
});
it("rejects cross-site, excessive body and private data without writing", async () => {
  expect((await POST(request(report,"203.0.113.2","https://else.invalid"))).status).toBe(403);
  expect((await POST(request({...report,password:"secret"}))).status).toBe(400);
  expect((await POST(request({...report, note:"x".repeat(5000)}))).status).toBe(413);
  expect(saveSiteErrorReport).not.toHaveBeenCalled();
});
it("limits repeated submissions and never returns database errors", async () => {
  vi.mocked(saveSiteErrorReport).mockRejectedValueOnce(new Error("private SQL"));
  const failed = await POST(request(report,"203.0.113.3"));
  expect(failed.status).toBe(503);
  expect(await failed.text()).not.toContain("private SQL");
  for (let i=0;i<11;i++) expect((await POST(request(report,"203.0.113.3"))).status).toBe(201);
  expect((await POST(request(report,"203.0.113.3"))).status).toBe(429);
});

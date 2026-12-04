import {beforeEach, describe, expect, it, vi} from "vitest";

vi.mock("@/lib/prisma", () => ({prisma: {siteFeedback: {createMany: vi.fn()}}}));
import {prisma} from "@/lib/prisma";
import {POST} from "./route";

const origin = "https://guokeey.cn";
const id = "fe34ccec-306b-4253-90ed-ea744a94a113";
const body = {id, text: "  希望支持收藏  "};
function request(payload: unknown = body, headers: Record<string, string> = {}, ip = "192.0.2.1") {
  return new Request(`${origin}/api/site-feedback`, {method:"POST", headers:{"Content-Type":"application/json", Origin:origin, "X-Real-IP":ip, ...headers}, body:JSON.stringify(payload)});
}

beforeEach(() => vi.mocked(prisma.siteFeedback.createMany).mockResolvedValue({count:1}));

describe("public suggestion submission", () => {
  it("stores only the UUID and trimmed message, without requiring login", async () => {
    const response = await POST(request({...body, phone:"not stored"}));
    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(await response.json()).toEqual({ok:true});
    expect(prisma.siteFeedback.createMany).toHaveBeenCalledWith({data:[{id, message:"希望支持收藏"}], skipDuplicates:true});
  });
  it("confirms an idempotent duplicate without exposing stored information", async () => {
    vi.mocked(prisma.siteFeedback.createMany).mockResolvedValueOnce({count:0});
    expect((await POST(request())).status).toBe(201);
  });
  it("rejects missing and cross-site origins, unsupported content types, invalid text and oversized bodies", async () => {
    expect((await POST(new Request(`${origin}/api/site-feedback`, {method:"POST"}))).status).toBe(403);
    expect((await POST(request(body, {Origin:"https://example.com"}))).status).toBe(403);
    expect((await POST(request(body, {"Sec-Fetch-Site":"cross-site"}))).status).toBe(403);
    expect((await POST(request(body, {"Content-Type":"text/plain"}))).status).toBe(415);
    for (const payload of [{...body, text:" "}, {...body, text:"a".repeat(1001)}, {...body, text:"a\0b"}, {...body, id:"invalid"}]) {
      expect((await POST(request(payload))).status).toBe(400);
    }
    expect((await POST(request({...body, padding:"x".repeat(8192)}))).status).toBe(413);
    expect(prisma.siteFeedback.createMany).not.toHaveBeenCalled();
  });
  it("limits writes using the ingress IP, without accepting a caller's forwarded chain", async () => {
    for (let i = 0; i < 6; i++) expect((await POST(request(body, {}, "192.0.2.3"))).status).toBe(201);
    const blocked = await POST(request(body, {"X-Forwarded-For":"192.0.2.99"}, "192.0.2.3"));
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(prisma.siteFeedback.createMany).toHaveBeenCalledTimes(6);
  });
  it("reports a failed write without disclosing the suggestion or database error", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      vi.mocked(prisma.siteFeedback.createMany).mockRejectedValueOnce(new Error("private SQL details"));
      const response = await POST(request());
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({error:"暂时无法提交，请稍后重试。"});
      expect(log.mock.calls.flat().join(" ")).not.toMatch(/SQL details|收藏/);
    } finally {log.mockRestore();}
  });
});

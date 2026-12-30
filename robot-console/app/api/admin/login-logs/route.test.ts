import {beforeEach, expect, it, vi} from "vitest";
import {getAccountDirectoryAccess} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {GET} from "./route";

vi.mock("@/lib/auth", () => ({getAccountDirectoryAccess: vi.fn()}));
vi.mock("@/lib/prisma", () => ({prisma: {loginLog: {findMany: vi.fn()}}}));

const request = (query = "") => new Request("http://localhost/api/admin/login-logs" + query);

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getAccountDirectoryAccess).mockResolvedValue({user: {id: "admin", name: "园方", role: "ADMIN"}, viaSmsGate: false});
});

it("denies visitors and non-admins before reading logs", async () => {
  vi.mocked(getAccountDirectoryAccess).mockResolvedValueOnce(null).mockResolvedValueOnce("forbidden");
  expect((await GET(request())).status).toBe(401);
  expect((await GET(request())).status).toBe(403);
  expect(prisma.loginLog.findMany).not.toHaveBeenCalled();
});

it("returns a private page of logins, masking phones and preserving repeated accounts", async () => {
  const loggedInAt = new Date("2026-12-30T01:00:00Z");
  const rows = Array.from({length: 21}, (_, i) => ({
    id: 25 - i, loggedInAt, method: "password", userId: "private",
    user: {name: "小王", phone: "13800138000", username: i ? "teacher" : null},
  }));
  vi.mocked(prisma.loginLog.findMany).mockResolvedValueOnce(rows).mockResolvedValueOnce([]);
  const response = await GET(request());
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  const data = await response.json();
  expect(data.logs).toHaveLength(20);
  expect(data.logs[0]).toEqual({id: 25, name: "小王", account: "138****8000", loggedInAt: loggedInAt.toISOString(), method: "password"});
  expect(data.logs[1].account).toBe("@teacher");
  expect(JSON.stringify(data)).not.toMatch(/13800138000|private/);
  expect(data.nextCursor).toBe(6);
  expect(await (await GET(request("?cursor=6"))).json()).toEqual({logs: [], nextCursor: null});
  expect(prisma.loginLog.findMany).toHaveBeenLastCalledWith(expect.objectContaining({
    cursor: {id: 6}, skip: 1, take: 21, orderBy: [{loggedInAt: "desc"}, {id: "desc"}],
  }));
});

it("rejects invalid cursors and hides database errors", async () => {
  for (const cursor of ["", "0", "-1", "abc", "2147483648"]) {
    expect((await GET(request("?cursor=" + cursor))).status).toBe(400);
  }
  expect(prisma.loginLog.findMany).not.toHaveBeenCalled();
  vi.mocked(prisma.loginLog.findMany).mockRejectedValue(new Error("sensitive"));
  const response = await GET(request());
  expect(response.status).toBe(503);
  expect(await response.text()).not.toContain("sensitive");
});

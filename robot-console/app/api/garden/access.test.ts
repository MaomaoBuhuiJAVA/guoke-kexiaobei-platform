import { afterEach, describe, expect, it, vi } from "vitest";
import { getSessionUser, type SessionUser } from "@/lib/auth";
import { performAction } from "@/lib/garden";
import { POST } from "./route";
import { GET } from "./[...asset]/route";

vi.mock("@/lib/auth", () => ({ getSessionUser: vi.fn() }));
vi.mock("@/lib/native-workflow/model", () => ({ completeModel: vi.fn() }));
vi.mock("@/lib/garden", () => ({
  config: async () => ({ codes: ["entry", "station", "end"], removed: [] }),
  gardenQR: async () => "<svg/>",
  noCache: {},
  performAction: vi.fn(async (_payload, manager) => ({ manager })),
}));

const teacher: SessionUser = {
  id: "synthetic", role: "USER", name: "测试", accountType: "TEACHER",
  identityVerified: true, phoneVerified: true, phone: "review-test",
};
const origin = "https://guokeey.cn";
async function service(a: string) {
  const body = JSON.stringify({ a, admin: true, canReview: true, key: "test-class" });
  return POST(new Request(origin + "/api/garden", {
    method: "POST", body,
    headers: { origin, "content-type": "application/json", "content-length": String(body.length) },
  }));
}
async function qr() {
  return GET(new Request(origin + "/api/garden/qr/1"), { params: Promise.resolve({ asset: ["qr", "1"] }) });
}

afterEach(() => vi.unstubAllEnvs());
describe("游园管理沿用投稿审核授权", () => {
  it.each<[string, SessionUser | null, boolean]>([
    ["管理员", { ...teacher, role: "ADMIN", phone: null }, true],
    ["已核验的审核教师", teacher, true],
    ["未列入审核名单的教师", { ...teacher, phone: "ordinary" }, false],
    ["身份未核验", { ...teacher, identityVerified: false }, false],
    ["手机未核验", { ...teacher, phoneVerified: false }, false],
    ["家长", { ...teacher, accountType: "PARENT" }, false],
    ["仅带班口令", null, false],
  ])("%s", async (_, user, allowed) => {
    vi.stubEnv("REVIEW_TEACHER_PHONES", "review-test");
    vi.mocked(getSessionUser).mockResolvedValue(user);
    for (const action of ["info", "office", "stationSave", "movePins", "overview", "createEvent", "review"]) {
      await service(action);
      expect(performAction).toHaveBeenLastCalledWith(expect.objectContaining({a: action}), allowed, user?.id);
    }
    expect((await qr()).status).toBe(allowed ? 200 : 403);
  });
  it("撤出审核名单后不继续使用旧权限", async () => {
    vi.stubEnv("REVIEW_TEACHER_PHONES", "");
    vi.mocked(getSessionUser).mockResolvedValue({ ...teacher, canReview: true });
    expect((await qr()).status).toBe(403);
    expect((await service("advice")).status).toBe(403);
  });
});

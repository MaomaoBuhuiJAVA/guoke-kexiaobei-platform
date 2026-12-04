import {beforeEach, describe, expect, it, vi} from "vitest";

vi.mock("@/lib/auth", () => ({requireAdmin: vi.fn()}));
vi.mock("@/lib/prisma", () => ({prisma: {siteFeedback: {findMany: vi.fn()}}}));
import {requireAdmin} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import FeedbackInbox from "./page";

beforeEach(() => vi.mocked(requireAdmin).mockResolvedValue(null));

describe("administrator inbox", () => {
  it("does not query the database without a current administrator session", async () => {
    await expect(FeedbackInbox({searchParams: Promise.resolve({})})).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    expect(prisma.siteFeedback.findMany).not.toHaveBeenCalled();
  });
  it("reads one bounded page only after authorization", async () => {
    vi.mocked(requireAdmin).mockResolvedValue({role:"ADMIN"} as NonNullable<Awaited<ReturnType<typeof requireAdmin>>>);
    vi.mocked(prisma.siteFeedback.findMany).mockResolvedValue([{id:"id", message:"匿名建议", createdAt:new Date("2026-12-04")}]);
    await expect(FeedbackInbox({searchParams: Promise.resolve({page:"2"})})).resolves.toBeTruthy();
    expect(prisma.siteFeedback.findMany).toHaveBeenCalledWith({orderBy:[{createdAt:"desc"},{id:"desc"}], skip:30, take:31});
  });
});

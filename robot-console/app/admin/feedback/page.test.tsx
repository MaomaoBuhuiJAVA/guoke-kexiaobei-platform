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

vi.mock("@/lib/site-error-report-store", () => ({listSiteErrorGroups: vi.fn()}));
import {listSiteErrorGroups} from "@/lib/site-error-report-store";

it("protects the separate error inbox and reads only its requested page", async () => {
  const searchParams = Promise.resolve({view:"errors",page:"2"});
  await expect(FeedbackInbox({searchParams})).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  expect(listSiteErrorGroups).not.toHaveBeenCalled();
  vi.mocked(requireAdmin).mockResolvedValue({role:"ADMIN"} as NonNullable<Awaited<ReturnType<typeof requireAdmin>>>);
  vi.mocked(listSiteErrorGroups).mockResolvedValue([{id:"test", traceId:"trace", feature:"video", stage:"play", issue:"media_decode", actions:["video_play"], status:null,line:null,column:null,count:2,createdAt:new Date()}]);
  await expect(FeedbackInbox({searchParams})).resolves.toBeTruthy();
  expect(listSiteErrorGroups).toHaveBeenCalledWith(30,31);
  expect(prisma.siteFeedback.findMany).not.toHaveBeenCalled();
});

import { afterEach, describe, expect, it, vi } from "vitest";
import packaged from "@/data/science-knowledge.json";
import type { ScienceKnowledgeItem } from "@/lib/science-types";
import { retrieveTeachingResources } from "./resources";
import { runTeachingWorkflow } from "./run";

const catalog = packaged as unknown as ScienceKnowledgeItem[];
const water = "找中班关于水循环的科学故事";
const search = (query = water) => retrieveTeachingResources(query, {catalog, allowSemantic: true});
let testNumber = 0;

function setup() {
  // Give each case a separate cache key. None of these URLs should resolve.
  const endpoint = `https://test-${++testNumber}.invalid/v1/embeddings`;
  vi.stubEnv("GUOKE_SEMANTIC_SEARCH", "1");
  vi.stubEnv("GUOKE_EMBEDDING_URL", endpoint);
  vi.stubEnv("GUOKE_EMBEDDING_MODEL", "Qwen/Qwen3-Embedding-0.6B");
  vi.stubEnv("GUOKE_EMBEDDING_API_KEY", "synthetic-key");
  const fetcher = vi.fn<typeof fetch>().mockImplementation(async (_, init) => {
    const {input} = JSON.parse(String(init?.body)) as {input:string[]};
    const data = input.map((text, index) => ({
      index,
      embedding: /水循环|云雨/u.test(text) ? [1,0,0] : /磁石吸附|磁铁/u.test(text) ? [0,1,0] : [0,0,1],
    })).reverse();
    return Response.json({data});
  });
  vi.stubGlobal("fetch", fetcher);
  return {endpoint, fetcher};
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("optional public catalogue topic matching", () => {
  it("keeps the normal path unchanged unless both the server and the caller opt in", async () => {
    const {fetcher} = setup();
    expect((await retrieveTeachingResources(water, {catalog})).items).toEqual([]);
    vi.stubEnv("GUOKE_SEMANTIC_SEARCH", "");
    expect((await search()).items).toEqual([]);
    vi.stubEnv("GUOKE_SEMANTIC_SEARCH", "1");
    vi.stubEnv("GUOKE_EMBEDDING_URL", "http://untrusted.invalid/embeddings");
    expect((await search()).items).toEqual([]);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("bypasses named titles, media, personal data, follow-ups, explicit resource IDs and rule hits", async () => {
    const {fetcher} = setup();
    for (const query of ["找中班《水循环》的科学故事", "找中班水循环的科学故事视频", "请复盘中班水循环的科学故事",
      "为了王老师找中班水循环的科学故事", "找中班水循环的科学故事 https://example.com", "帮我找小班关于风的科学诗",
      "找中班水循环的科学故事\n观察：一组参加", "再来一首水循环", "水循环"]) await search(query);
    await retrieveTeachingResources(water, {catalog, allowSemantic:true, resourceIds:[catalog[0].id]});
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("only embeds a constant vocabulary, deduplicates concurrent calls and enforces age/category", async () => {
    const {fetcher, endpoint} = setup();
    const [first, second] = await Promise.all([search(), search("推荐小班磁石吸附的科学诗")]);
    expect(first.sources).toContain("小水滴的旅行");
    expect(first.items.every(x=>x.ageLabel === "中班" && x.category === "科学故事" && x.topic === "水科学与气象自然")).toBe(true);
    expect(second.sources).toContain("磁铁的秘密");
    expect((await search("找大班关于水循环的科学故事")).items).toEqual([]);
    expect((await search("找中班关于水循环的科学实验")).items).toEqual([]);
    expect((await search()).sources).toEqual(first.sources);
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url,init] = fetcher.mock.calls[0];
    expect(url).toBe(endpoint);
    expect(init?.redirect).toBe("error");
    const payload = JSON.parse(String(init?.body));
    expect(payload.input).toHaveLength(10);
    expect(payload.input).toContain("磁石吸附");
    expect(String(init?.body)).not.toMatch(/中班|小班|推荐|故事|小水滴的旅行|王老师|synthetic-key/u);
  });

  it("rejects weak or ambiguous matches and malformed vectors", async () => {
    for (const mode of ["ambiguous", "weak", "invalid", "wrongTopic"]) {
      const {fetcher} = setup();
      fetcher.mockImplementationOnce(async (_,init) => {
        const input:string[] = JSON.parse(String(init?.body)).input;
        return Response.json({data:input.map((s,index)=>({index,embedding:
          mode === "invalid" ? [] : mode === "ambiguous" || s === "水循环" || (mode === "wrongTopic" && /影子/u.test(s)) ? [1,0] : /云雨/u.test(s) ? [0.6,0.8] : [0,1]}))});
      });
      expect((await search()).items).toEqual([]);
    }
  });

  it("supports the UI welcome turn and blocks prior user turns", async () => {
    const {fetcher} = setup();
    const previous = await runTeachingWorkflow({message:water, history:[{role:"user",content:"观察记录"}]}, {catalog});
    expect(previous.sources).toEqual([]);
    expect(fetcher).not.toHaveBeenCalled();
    const fresh = await runTeachingWorkflow({message:water, history:[{role:"assistant",content:"你好，我是科小贝。"}]}, {catalog});
    expect(fresh.sources).toContain("小水滴的旅行");
    expect(fresh.reply).toContain("主题相近");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("uses the approved offline index without network access or accidental remote fallback", async () => {
    const {fetcher} = setup();
    vi.stubEnv("GUOKE_SEMANTIC_SEARCH", "offline");
    const result = await runTeachingWorkflow({message:"找中班关于水循环的科学故事"},{catalog});
    expect(result.sources).toContain("小水滴的旅行");
    expect(result.reply).toContain("主题相近");
    expect((await search("找中班雨水的来历的科学故事")).sources).toContain("雨从哪里来");
    expect((await search("找小班食盐和鸡蛋的科学实验")).sources).toContain("会漂浮的鸡蛋");
    for (const q of ["找中班关于水下照明的科学故事", "找小班水循环的科学故事", "找中班《水循环》的科学故事",
      "找中班关于水循环的科学实验","找中班地球公转的科学故事"]) expect((await search(q)).sources).toEqual([]);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("falls back on connection failure and backs off", async () => {
    const {fetcher} = setup();
    fetcher.mockRejectedValueOnce(new Error("offline"));
    expect((await search()).items).toEqual([]);
    expect((await search()).items).toEqual([]);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("bounds the wait even when the provider ignores cancellation", async () => {
    const {fetcher} = setup();
    fetcher.mockImplementationOnce(()=>new Promise(()=>{}));
    vi.useFakeTimers();
    const answer = search();
    await vi.advanceTimersByTimeAsync(1000);
    expect((await answer).items).toEqual([]);
    expect(fetcher.mock.calls[0][1]?.signal?.aborted).toBe(true);
  });
});

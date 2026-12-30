import { afterEach, describe, expect, it, vi } from "vitest";
import packaged from "../src/data/science-knowledge.json";
import type { ScienceKnowledgeItem } from "../src/lib/science-types";
import { retrieveTeachingResources } from "../src/lib/native-workflow/resources";

// Reviewed positive examples and expected title(s), never copied from a user's history.
// Keep near misses in the report instead of filtering them out.
const examples: [string, string][] = [
  ["小班科学诗，主题是风", "风爷爷的玩具"],
  ["小班关于风的科学诗", "飞呀飞"],
  ["中班科学诗，以风为主题", "风在哪里"],
  ["找中班油和水为什么混不到一起的科学实验", "水油分离实验"],
  ["中班科学实验：水和油为什么不相溶", "水油分离实验"],
  ["找小班鸡蛋浮起来的科学实验", "会漂浮的鸡蛋"],
  ["推荐大班关于磁铁的科学诗", "磁铁好朋友"],
  ["找一首小班磁铁的科学诗", "磁铁的秘密"],
  ["找中班关于水循环的科学故事", "小水滴的旅行"],
  ["找中班雨水的来历的科学故事", "雨从哪里来"],
  ["推荐小班吸铁石的科学诗", "磁铁的秘密"],
  ["找大班磁石吸附的科学诗", "磁铁好朋友"],
  ["找中班光线遮挡的科学诗", "光和影子"],
  ["找中班空气流动的科学诗", "风在哪里"],
  ["找小班食盐和鸡蛋的科学实验", "悬浮鸡蛋"],
  ["找大班盐水浮力的科学实验", "悬浮的鸡蛋"],
  ["帮我找托班的蚂蚁科学诗", "蚂蚁的触角电话"],
  ["小班蜗牛的科学故事", "蜗牛的牙齿"],
  ["找中班彩虹的科学故事", "彩虹的秘密"],
  ["找中班科学故事《恐龙去哪了》", "恐龙去哪了"],
  ["找中班关于种子的科学诗", "小种子"],
  ["查找小班关于月亮的科学诗", "月亮变变变"],
  ["中班小水滴的科学故事", "小水滴的旅行"],
  ["托班关于雪花的科学诗", "小雪花"],
  ["找大班有关太阳的科学诗", "太阳和月亮"],
  ["找小班的星星科学诗", "小星星的悄悄话"],
  ["托班科学故事《神奇的虹吸》", "神奇的虹吸"],
  ["推荐中班的四季科学诗", "四季小娃娃"],
  ["找小班关于毛毛虫的科学故事", "好饿的毛毛虫"],
  ["找中班的泡泡科学实验", "神奇泡泡实验"],
  ["找中班科学实验《人造雪》", "人造雪"],
  ["推荐大班的空气动力科学实验", "空气动力小汽车"],
  ["找中班的毛细现象科学实验", "神奇的毛细现象"],
  ["推荐小班的泡泡液科学实验", "自制泡泡液"],
  ["找托班科学故事《海水为什么是咸的？》", "海水为什么是咸的？"],
  ["找小班关于种子的科学故事", "小种子的魔法"],
  ["推荐大班的太阳能科学实验", "神奇的太阳能直升机"],
  ["找中班科学实验《奇妙的饮水机》", "奇妙的饮水机"],
  ["找小班科学故事《猴子捞月》", "猴子捞月"],
  ["推荐中班的蚕宝宝科学诗", "可爱的蚕宝宝"],
];
const misses = [
  "找《月亮上修风车》的实验视频", "找中班《水循环》的科学故事", "找小班水油分离实验",
  "找中班地球公转的科学故事", "找中班关于水下照明的科学故事", "找大班科学实验《星云灯》",
  "找中班《风爷爷的玩具》科学诗", "找大班《小水滴的旅行》科学故事",
  "找中班关于水循环的科学实验", "找中班《磁石吸附》的科学诗",
];

afterEach(() => vi.unstubAllEnvs());
describe("园本资料检索回归样本", () => {
  it("比较同一批问题在关键词与离线主题索引下的前三项命中，并拒绝错龄和空题", async () => {
    const catalog = packaged as unknown as ScienceKnowledgeItem[];
    expect(examples).toHaveLength(40);
    expect(misses).toHaveLength(10);
    const scores: number[] = [];
    for (const mode of ["", "offline"]) {
      vi.stubEnv("GUOKE_SEMANTIC_SEARCH", mode);
      const errors:string[] = [];
      for (const [query, title] of examples) {
        const age = query.match(/托班|小班|中班|大班/u)?.[0];
        const category = query.match(/科学故事|科学诗|科学实验/u)?.[0];
        expect(catalog.some(t=>t.title===title && t.ageLabel===age && t.category===category),query).toBe(true);
        const {items} = await retrieveTeachingResources(query,{catalog, allowSemantic:true});
        expect(items.every(x=>x.ageLabel===age && x.category===category),query).toBe(true);
        if (!items.slice(0,3).some(x=>x.title===title)) errors.push(query);
      }
      for (const query of misses) {
        const {items,labLinks} = await retrieveTeachingResources(query,{catalog,allowSemantic:true});
        expect(items,query).toEqual([]);
        expect(labLinks,query).toEqual([]);
      }
      scores.push(examples.length-errors.length);
      console.log(mode || "rules", scores.at(-1), "未进前三", errors);
    }
    expect(scores[1]).toBeGreaterThanOrEqual(36);
    expect(scores[1]).toBeGreaterThan(scores[0]);
  });
});

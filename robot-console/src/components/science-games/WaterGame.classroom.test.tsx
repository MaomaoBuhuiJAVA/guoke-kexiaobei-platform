import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { WATER_OBJECTS, createWaterWorld, type WaterObjectId } from "@/lib/science-games/water-world";
import { classroomSummary, type Predictions } from "@/lib/science-games/water-classroom";
import { WaterGame } from "./WaterGame";
import { WaterInquiry } from "./WaterInquiry";

const mode = vi.hoisted(() => ({ search: "" }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(mode.search) }));
vi.mock("next/link", () => ({ default: "a" }));
vi.mock("./useGameReward", () => ({ useGameReward: () => ({
  reward: null, pending: false, award: vi.fn(), clearReward: vi.fn(),
}) }));

const guesses: Predictions = { wood: "沉", steel: "沉", "clay-ball": "浮", "clay-boat": "浮" };
const ids = WATER_OBJECTS.map(o => o.id);
const controls = { onPredict: vi.fn(), onStart: vi.fn(), onDrop: vi.fn(), onReset: vi.fn() };

describe("沉浮课堂", () => {
  it("自由模式保留拖动和辅助投放，能从游戏进入课堂", () => {
    mode.search = "";
    const $ = load(renderToStaticMarkup(<WaterGame />));
    expect($("canvas").attr("tabindex")).toBe("0");
    expect($("details button")).toHaveLength(4);
    expect($("a[href='/games/play/water?classroom=1']").text()).toContain("课堂探究");
  });

  it("课堂模式先展示预测，投放、拖动和答案均未开放", () => {
    mode.search = "classroom=1";
    const $ = load(renderToStaticMarkup(<WaterGame />));
    expect($("canvas").attr("tabindex")).toBe("-1");
    expect($("canvas").attr("aria-disabled")).toBe("true");
    expect($("button[aria-pressed=false]")).toHaveLength(8);
    expect($("button:contains('开始验证')").prop("disabled")).toBe(true);
    expect($("body").text()).not.toMatch(/浮起来了|沉下去了|登录后|复制小结/);
    expect($("details button")).toHaveLength(0);
  });

  it("预测未填满时不能开始，填满后可开始验证", () => {
    for (const predictions of [{wood: "沉"} as Predictions, guesses]) {
      const $ = load(renderToStaticMarkup(<WaterInquiry {...controls} predictions={predictions} observed={[]} predicting />));
      expect($("button:contains('开始验证')").prop("disabled")).toBe(predictions !== guesses);
    }
  });

  it("未完成时只显示已经观察到的结果，未观察物体可用按钮投放", () => {
    const $ = load(renderToStaticMarkup(<WaterInquiry {...controls} predictions={guesses} observed={["wood"]} predicting={false} />));
    expect($("body").text()).toContain("浮起来了");
    expect($("body").text()).not.toMatch(/沉下去了|复制小结/);
    expect($("button[aria-label^='放入']")).toHaveLength(3);
  });

  it("不提前生成小结，也不能用重复物体凑足数量", () => {
    expect(classroomSummary({}, ids)).toBe("");
    expect(classroomSummary(guesses, ["wood", "wood", "steel", "clay-ball"])).toBe("");
  });

  it("按物理模拟反馈完成对照，区分预测和模拟、保留追问，不评价答对率", () => {
    const observed: WaterObjectId[] = [];
    const world = createWaterWorld(id => observed.push(id));
    for (const id of ids) world.drop(id);
    for (let i = 0; i < 600; i++) world.update(1000 / 60);
    const text = classroomSummary(guesses, observed);
    expect(text).toContain("模拟");
    expect(text).toContain("松木块：猜会沉，模拟中浮起来了");
    expect(text).toContain("橡皮泥球：猜会浮，模拟中沉下去了");
    expect(text).toContain("橡皮泥船：猜会浮，模拟中浮起来了");
    expect(text).toContain("追问");
    expect(text).not.toMatch(/答对|错误|得分|掌握/);
    const $ = load(renderToStaticMarkup(<WaterInquiry {...controls} predictions={guesses} observed={observed} predicting={false} />));
    expect($("body").text()).toContain("复制小结");
    expect($("button").map((_, button) => $(button).text()).get()).toEqual(["复制小结", "再猜一次"]);
    world.destroy();
  });
});

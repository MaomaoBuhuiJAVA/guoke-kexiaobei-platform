import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { MagnetGame } from "./MagnetGame";
import { MaterialComparison } from "./MagnetInquiry";
import { ShadowGame } from "./ShadowGame";

vi.mock("./useGameReward", () => ({ useGameReward: () => ({
  pending: false, reward: null, award: vi.fn(), clearReward: vi.fn(),
}) }));

describe("磁力和光影探究", () => {
  it("保留磁力自由玩法，默认不展开课堂记录", () => {
    const $ = load(renderToStaticMarkup(<MagnetGame />));
    expect($("canvas").attr("tabindex")).toBe("0");
    expect($("button[aria-expanded=false]").text()).toContain("先猜一猜");
    expect($("[aria-pressed]")).toHaveLength(0);
    expect($("body").text()).not.toContain("吸不起铝罐");
  });

  it("预测只标记选中的猜想，未猜的材料不预填答案", () => {
    const $ = load(renderToStaticMarkup(
      <MaterialComparison guesses={{铝罐:false}} observations={{}} observing={false} onRecord={vi.fn()}/>
    ));
    expect($("[role=group]")).toHaveLength(4);
    expect($("[aria-pressed]")).toHaveLength(8);
    expect($("[aria-pressed=true]")).toHaveLength(1);
    expect($("[aria-pressed=true]").attr("aria-label")).toBe("铝罐不能吸起");
    expect($("[role=status]")).toHaveLength(0);
  });

  it("观察保留每项原始猜想，全部记下后才出现材料对照，不评判能力", () => {
    const guesses = {铁质回形针:true, 木块:false, 铝罐:true, 塑料积木:false};
    for (const complete of [false, true]) {
      const observations = {铁质回形针:true, 木块:false, 铝罐:false, ...(complete ? {塑料积木:false} : {})};
      const $ = load(renderToStaticMarkup(
        <MaterialComparison guesses={guesses} observations={observations} observing onRecord={vi.fn()}/>
      ));
      expect($("[aria-label='铝罐'] small").text()).toBe("猜能吸起");
      expect($("[aria-label='铝罐没吸起来']").attr("aria-pressed")).toBe("true");
      expect($("[aria-pressed=true]")).toHaveLength(complete ? 4 : 3);
      expect($("body").text().includes("吸不起铝罐")).toBe(complete);
      expect($("body").text()).not.toMatch(/答对|错误|积分|掌握/);
    }
  });

  it("影子工坊提供两个固定选项，默认仍为第一关自由挑战", () => {
    const $ = load(renderToStaticMarkup(<ShadowGame />));
    expect($("button[aria-pressed=true]").text()).toBe("自由挑战");
    expect($("button[aria-pressed=false]").map((_, el) => $(el).text()).get()).toEqual(["固定灯", "固定球"]);
    expect($("body").text()).toContain("把影子变大");
    expect($("canvas").attr("tabindex")).toBe("0");
  });
});

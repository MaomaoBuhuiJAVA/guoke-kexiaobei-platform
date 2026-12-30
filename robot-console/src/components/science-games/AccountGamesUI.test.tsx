import { existsSync } from "node:fs";
import museumGames from "../../../public/assets/science-games/museum/games.json";
import { parkGames } from "./park-catalog";
import { readFavorites } from "./park-preferences";
import workshopGames from "../../../public/assets/science-games/workshop/games.json";
import islandGames from "../../../public/assets/science-games/island/games.json";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ children, ...props }: { children: React.ReactNode }) => React.createElement("a", props, children) }));
vi.mock("./GameProvider", () => {
  const profile = { id: "fixture-profile", name: "旧档案", age: "中班", avatar: "planet" };
  return { useGameProgress: () => ({
    profile, progress: { version: 1, activeProfileId: profile.id, profiles: [profile], completions: [] },
    account: { id: "fixture-account", name: "测试账号" }, recordSource: "account", cloudBusy: false, cloudStatus: "ready", pendingCount: 0,
  }) };
});

import { GamesHome } from "./GamesHome";
import { ExplorationBoard } from "./ExplorationBoard";
import { ExplorerGrowth } from "./ExplorerGrowth";

describe("account-based game pages", () => {
  it("keeps the games home focused on the games without the record card or footer", () => {
    const $ = load(renderToStaticMarkup(<GamesHome />));
    expect($("section[aria-label='我的游戏记录']").length).toBe(0);
    expect($("footer").length).toBe(0);
    const titles = $("article h2").map((_, element) => $(element).text()).get();
    expect(titles).toHaveLength(34);
    expect(new Set(titles)).toEqual(new Set(["七杯混色实验室", "磁力打捞", "沉浮实验室", "影子工坊", ...islandGames.map(game => game.title), ...workshopGames.map(game => game.title), ...museumGames.map(game => game.title)]));
    expect(islandGames).toHaveLength(10);
    expect(new Set(islandGames.map(g => g.id)).size).toBe(10);
    islandGames.forEach((game, index) => {
      expect(game.number).toBe(index + 1);
      const card = $(`article#island-${game.id}`);
      expect(card.find("a").attr("href")).toBe(`/games/play/${game.id}`);
      expect(card.find("img").attr("src")).toBe(`/assets/science-games/island/covers/${game.id}.webp`);
    });
    expect($('a[href="/games/play/color-lab"]').attr("aria-label")).toBe("开始七杯混色实验室");
  });
  it("appends one matching card, cover and play link for each workshop game", () => {
    const $ = load(renderToStaticMarkup(<GamesHome />));
    expect(workshopGames).toHaveLength(10);
    expect(new Set([...islandGames, ...workshopGames].map(g => g.id)).size).toBe(20);
    workshopGames.forEach((game, index) => {
      expect(game.number).toBe(index + 11);
      const assets = ["index.html", "engine.js", "play.css", `${game.module}.js`,
        `covers/${game.id}.webp`, `${game.id}-art.webp`, `${game.id}-bg.webp`];
      for (const file of assets) {
        expect(existsSync(`public/assets/science-games/workshop/${file}`), file).toBe(true);
      }
      const card = $(`article#workshop-${game.id}`);
      expect(card.find("a").attr("href")).toBe(`/games/play/${game.id}`);
      expect(card.find("img").attr("src")).toBe(`/assets/science-games/workshop/covers/${game.id}.webp`);
      expect(card.find("h2").text()).toBe(game.title);
    });
  });
  it("includes all three collections once with play links, favorites and local artwork", () => {
    const $ = load(renderToStaticMarkup(<GamesHome />));
    expect(new Set(parkGames.map(g => g.id)).size).toBe(34);
    expect(parkGames.filter(g => g.collection !== "classic").map(g => g.number).sort((a,b) => a-b)).toEqual(Array.from({length:30},(_,i)=>i+1));
    for (const g of parkGames) {
      const card = $("article#" + g.anchor);
      expect(card.find("a").attr("href")).toBe("/games/play/" + g.id);
      expect(card.find("button[aria-pressed=false]")).toHaveLength(1);
      expect(existsSync("public" + g.image)).toBe(true);
    }
    for (const game of museumGames) {
      for (const file of ["index.html","play.css","engine.js",game.module+".js","scene-"+game.id+".webp",...game.extra.map(name=>name+".webp")]) {
        expect(existsSync("public/assets/science-games/museum/" + file),file).toBe(true);
      }
    }
    expect($(".cats button").length).toBe(5);
    expect($("#roll").length).toBe(1);
    expect(readFavorites('["lotus","wind","old","lotus"]')).toEqual(new Set(["lotus","wind"]));
    expect(readFavorites("[").size).toBe(0);
  });
  it("shows one online leaderboard without local scope tabs or personal summary", () => {
    const $ = load(renderToStaticMarkup(<ExplorationBoard />));
    const text = $("body").text();
    expect(text).not.toContain("我的科学游戏记录");
    expect(text).not.toContain("一起发现科学");
    expect(text).not.toContain("本机手册");
    expect(text).not.toContain("账号手册");
    expect(text).not.toContain("我的记录");
    expect($("[aria-label='榜单范围']").length).toBe(0);
    expect($("[aria-label='刷新排行榜']").length).toBe(1);
  });
  it("shows the account identity and records without a manual storage or sync panel", () => {
    const text = load(renderToStaticMarkup(<ExplorerGrowth />))("body").text();
    expect(text).toContain("测试账号");
    for (const removed of ["账号手册", "本机手册", "同步记录", "添加孩子", "当前档案"]) expect(text).not.toContain(removed);
  });
});

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
import { describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/lib/auth";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("next/link", () => ({ default: ({ children, ...props }: { children: React.ReactNode }) => React.createElement("a", props, children) }));
vi.mock("next/image", () => ({ default: (props: Record<string, unknown>) => {
  const imageProps = { ...props };
  delete imageProps.fill;
  delete imageProps.priority;
  delete imageProps.unoptimized;
  return React.createElement("img", imageProps);
} }));
vi.mock("./SciencePet", () => ({ SciencePet: () => null }));

import { AgentHome } from "./AgentHome";
import { ScienceLab } from "./ScienceLab";

// Isolated synthetic session props; these tests never create accounts or records.
const user: SessionUser = { id: "navigation-test", name: "导航测试用户", role: "USER" };
const renderers = [
  ["home", (session: SessionUser | null) => <AgentHome initialUser={session} />],
  ["lab", (session: SessionUser | null) => <ScienceLab initialItems={[]} initialUser={session} />],
] as const;

describe("science park navigation", () => {
  it("renders all three categories as direct links before hydration in both home menus", () => {
    const categories = ["科学诗", "科学故事", "科学实验"];
    for (const session of [null, user]) {
      const $ = load(renderToStaticMarkup(<AgentHome initialUser={session} />));
      for (const menu of [".home-category-actions", ".home-bottom-nav"]) {
        const links = $(menu).find("a").slice(0, 3);
        expect(links.map((_, link) => $(link).text()).get()).toEqual(categories);
        expect(links.map((_, link) => $(link).attr("href")).get()).toEqual(
          categories.map((category) => `/lab?type=${encodeURIComponent(category)}`),
        );
      }
    }
  });

  it("removes the home header shortcut and hero promotion for both session states", () => {
    for (const session of [null, user]) {
      const $ = load(renderToStaticMarkup(<AgentHome initialUser={session} />));
      expect($("header a[href='/games']").length).toBe(0);
      expect($(".home-hero__copy a[href='/games']").length).toBe(0);
    }
  });

  it("places the garden after the park on the library header and mobile bar", () => {
    const $ = load(renderToStaticMarkup(<ScienceLab initialItems={[]} initialUser={user} />));
    for (const label of ["主导航", "移动端主导航"]) {
      const links = $(`nav[aria-label='${label}'] a`).map((_, a) => $(a).attr("href")).get();
      expect(links.slice(-2)).toEqual(["/games", "/garden"]);
    }
  });

  for (const [name, render] of renderers) {
    it(`${name}: visitors keep the module actions without a park shortcut`, () => {
      const $ = load(renderToStaticMarkup(render(null)));
      const nav = $("nav[aria-label='移动端主导航']");
      expect(nav.find("button, a").length).toBe(name === "lab" ? 4 : 3);
      expect(nav.find("a[href='/games']").length).toBe(0);
    });

    it(`${name}: signed-in users get the park as a fourth bottom navigation link`, () => {
      const $ = load(renderToStaticMarkup(render(user)));
      const nav = $("nav[aria-label='移动端主导航']");
      expect(nav.find("button, a").length).toBe(name === "lab" ? 5 : 4);
      expect(nav.find("a[href='/games']").text()).toContain("科学乐园");
      expect(nav.attr("style")).toContain(name === "lab" ? "repeat(5," : "repeat(4,");
    });
  }
});

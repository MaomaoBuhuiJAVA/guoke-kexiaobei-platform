import {expect, it} from "vitest";
import {publicScienceItem} from "./science-privacy";
it("redacts a child attribution and repeated names without changing media addresses", () => {
  const input = {author: "小三班测试甲", excerpt: "演绎/提供：小三班测试甲", body: "测试甲分享的故事", sourceFile: "小三班测试甲.docx", title: "月亮", resources: [{title: "测试甲的视频", filePath: "小三班测试甲.mp4", source: "小三班测试甲", externalUrl: "/api/media/story-123.mp4"}], videoUrl: "/api/media/story-123.mp4"};
  const result = publicScienceItem(input);
  expect(JSON.stringify(result)).not.toContain("测试甲");
  expect(result.author).toBe("小朋友");
  expect(result.videoUrl).toBe(input.videoUrl);
  expect(result.resources[0].externalUrl).toBe(input.resources[0].externalUrl);
  expect(input.author).toBe("小三班测试甲");
});
it("preserves teacher attribution and scientific titles", () => {
  const item = {author: "示例老师", title: "小班科学", excerpt: "教师版", resources: []};
  expect(publicScienceItem(item)).toEqual(item);
});

// Compare booleans rather than printing children's names on assertion failures.
import catalog from "../data/science-knowledge.json";
const historical = catalog.filter(row => ["科学诗", "科学故事"].includes(row.category) && /班/u.test(row.author) && !/教师|老师/u.test(row.author));
it("restores verified historical credits in source order, but not class-only signatures", () => {
  let poems = 0, stories = 0, classOnly = 0, collaborations = 0;
  for (const row of historical) {
    const names = row.author.split("；").map(part => part.replace(/^.*?班\s*/u, "").trim()).filter(Boolean);
    const expected = names.join("、") || "小朋友";
    const input = {...row, body: `小朋友一起读。署名：${row.author}`, excerpt: row.author};
    const result = publicScienceItem(input);
    expect(result.author === expected && result.excerpt === expected && result.body === `小朋友一起读。署名：${expected}`).toBe(true);
    expect(result.videoUrl === row.videoUrl && input.author === row.author).toBe(true);
    if (!names.length) classOnly++;
    else if (row.category === "科学诗") poems++;
    else stories++;
    if (names.length > 1) collaborations++;
  }
  expect({poems,stories,classOnly,collaborations}).toEqual({poems:87,stories:15,classOnly:15,collaborations:14});
});
it("does not transfer consent to a new ID, another category, or a changed signature", () => {
  const item = historical.find(row => publicScienceItem(row).author !== "小朋友")!;
  for (const change of [{id:"new"},{category:"科学实验"},{author:"中二班测试乙"}]) {
    expect(publicScienceItem({...item,...change}).author === "小朋友").toBe(true);
  }
});

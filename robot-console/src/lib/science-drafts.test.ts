import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import {
  createScienceDraft,
  deleteScienceDraft,
  hasScienceDraftContent,
  listScienceDrafts,
  readScienceDraft,
  saveScienceDraft,
  updateScienceDraftAttachments,
} from "./science-drafts";

describe("local science submission drafts", () => {
  it("does not treat a fresh upload as a draft, but keeps attachments without text", () => {
    const fresh = createScienceDraft("empty-account", "科学诗");
    expect(hasScienceDraftContent(fresh)).toBe(false);
    const poemFile = new File(["poem"], "poem.txt");
    expect(hasScienceDraftContent({ ...fresh, files: { ...fresh.files, poemFile } })).toBe(true);
  });

  it("restores the actual files and ordered experiment steps with captions", async () => {
    const draft = createScienceDraft("experiment-account", "科学实验");
    draft.fields.title = "纸桥承重";
    draft.fields.objectives = "观察承重";
    draft.files.supportingFile = new File(["lesson"], "lesson.txt", { type: "text/plain", lastModified: 123 });
    draft.stepImages = [
      { file: new File(["two"], "second.png", { type: "image/png" }), caption: "先观察" },
      { file: new File(["one"], "first.png", { type: "image/png" }), caption: "再记录" },
    ];
    await saveScienceDraft(draft);
    const reloaded = await readScienceDraft(draft.accountId, draft.id);
    expect(reloaded?.fields).toEqual(draft.fields);
    expect(reloaded?.stepImages.map(({ file, caption }) => [file.name, caption])).toEqual([
      ["second.png", "先观察"], ["first.png", "再记录"],
    ]);
    expect(await reloaded?.stepImages[0].file.text()).toBe("two");
    const doc = reloaded?.files.supportingFile;
    expect(doc).toBeInstanceOf(File);
    expect([doc?.name, doc?.type, doc?.lastModified, await doc?.text()]).toEqual(["lesson.txt", "text/plain", 123, "lesson"]);
  });

  it("keeps files across text-only updates and removes them on request", async () => {
    const fresh = createScienceDraft("replace-files-account", "科学实验");
    const image = { file: new File(["image"], "step.png"), caption: "原说明" };
    const initial = updateScienceDraftAttachments(fresh, { ...fresh, stepImages: [image] });
    await saveScienceDraft(initial);
    const edited = updateScienceDraftAttachments(initial, { ...initial, stepImages: [{ ...image, caption: "新说明" }] });
    expect(edited.attachmentVersion).toBe(initial.attachmentVersion);
    await saveScienceDraft(edited);
    const [restoredImage] = (await readScienceDraft(fresh.accountId, fresh.id))!.stepImages;
    expect(restoredImage.caption).toBe("新说明");
    expect(await restoredImage.file.text()).toBe("image");
    await saveScienceDraft(updateScienceDraftAttachments(edited, { ...edited, stepImages: [] }));
    expect((await readScienceDraft(fresh.accountId, fresh.id))?.stepImages).toEqual([]);
  });

  it("isolates accounts, keeps multiple drafts of one type, and only deletes the chosen draft", async () => {
    const first = createScienceDraft("teacher-one", "科学故事");
    const second = createScienceDraft(first.accountId, first.category);
    const other = createScienceDraft("teacher-two", "科学诗");
    const videoFile = new File(["video"], "story.mp4", { type: "video/mp4" });
    const earlier = saveScienceDraft({ ...first, fields: { ...first.fields, title: "第一版" } });
    const latest = saveScienceDraft(updateScienceDraftAttachments(first, { ...first, fields: { ...first.fields, title: "最终版" }, files: { ...first.files, videoFile } }));
    await Promise.all([earlier, latest, saveScienceDraft(second), saveScienceDraft(other)]);
    expect(await listScienceDrafts(first.accountId)).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: first.id, title: "最终版", category: "科学故事" }),
      expect.objectContaining({ id: second.id }),
    ]));
    expect((await listScienceDrafts(other.accountId)).map((draft) => draft.id)).toEqual([other.id]);
    expect(await readScienceDraft(other.accountId, first.id)).toBeNull();
    await deleteScienceDraft(other.accountId, first.id);
    expect(await (await readScienceDraft(first.accountId, first.id))?.files.videoFile?.text()).toBe("video");
    await deleteScienceDraft(first.accountId, first.id);
    expect(await readScienceDraft(first.accountId, first.id)).toBeNull();
    expect((await listScienceDrafts(first.accountId)).map((draft) => draft.id)).toEqual([second.id]);
  });
});

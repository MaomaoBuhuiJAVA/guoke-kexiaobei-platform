import {execFileSync} from "node:child_process";
import {mkdtemp, readFile, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {afterAll, beforeAll, expect, it, vi} from "vitest";
import {withPlayableScienceVideo} from "./science-video";

let dir: string;
beforeAll(async () => {dir = await mkdtemp(path.join(tmpdir(), "science-video-test-"));});
afterAll(async () => {await rm(dir, {recursive:true, force:true});});
async function sample(codec?: string) {
  const name = `${codec ?? "audio"}.mp4`, target = path.join(dir, name);
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...(codec ? ["-f", "lavfi", "-i", "testsrc2=size=64x48:rate=5"] : []), "-f", "lavfi", "-i", "sine=frequency=220", "-t", "0.4", ...(codec ? ["-c:v", codec, "-threads:v", "1"] : []), "-c:a", "aac", target], {stdio:"ignore"});
  return new File([new Uint8Array(await readFile(target))], name, {type:"video/mp4"});
}
it.each(["libx264", "libx265"])("produces a seekable H.264/AAC MP4 with real frames from %s", async codec => {
  let temporary = "";
  const result = await withPlayableScienceVideo(await sample(codec), 1024*1024, async file => {
    temporary = file;
    const metadata = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-count_frames", "-show_entries", "stream=codec_name,pix_fmt,nb_read_frames", "-of", "json", file], {encoding:"utf8"}));
    expect(metadata.streams[0]).toMatchObject({codec_name:"h264", pix_fmt:"yuv420p", nb_read_frames:"2"});
    expect(metadata.streams[1].codec_name).toBe("aac");
    const bytes = await readFile(file); expect(bytes.indexOf("moov")).toBeLessThan(bytes.indexOf("mdat"));
    return "saved";
  });
  expect(result).toBe("saved"); await expect(readFile(temporary)).rejects.toMatchObject({code:"ENOENT"});
});
it("never stores audio-only or unreadable files as videos", async () => {
  const save = vi.fn();
  await expect(withPlayableScienceVideo(await sample(), 1024*1024, save)).rejects.toThrow("没有视频画面轨道");
  await expect(withPlayableScienceVideo(new File(["not video"], "x.mp4"), 1024, save)).rejects.toThrow("无法读取");
  expect(save).not.toHaveBeenCalled();
});

import type {ObserveVideo} from "./science-failure-log";
import type {UploadStage} from "./science-media-diagnostics";
import {execFile} from "node:child_process";
import {Readable} from "node:stream";
import type {ReadableStream as NodeReadableStream} from "node:stream/web";
import {createWriteStream} from "node:fs";
import {mkdtemp, readFile, rm, stat} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {pipeline} from "node:stream/promises";
import {promisify} from "node:util";
import {OssUploadValidationError} from "./upload-error";

const run = promisify(execFile);
const advice = "请重新导出为 MP4（H.264 视频、AAC 音频）后上传";
const safeInput = ["-protocol_whitelist", "file", "-format_whitelist", "mov,matroska,webm,avi", "-max_alloc", "67108864"];
let busy = false;
async function tool(name: "ffmpeg" | "ffprobe", args: string[], timeout: number, observe?: ObserveVideo) {
  const command = process.platform === "linux" && process.env.NODE_ENV === "production" ? path.resolve("media-tools", name) : name;
  try {
    return (await run(command, ["-v", "error", ...args], {timeout, killSignal: "SIGKILL", maxBuffer: 128 * 1024,
      windowsHide: true, encoding: "utf8", env: {NODE_ENV: process.env.NODE_ENV, PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, LANG: "C"}})).stdout;
  } catch (e) {
    const error = e as {code?: string; killed?: boolean; signal?: string};
    observe?.({tool:name, timeoutMs:timeout, exitCode:typeof error.code === "number" ? error.code : undefined, signal:["SIGKILL","SIGTERM","SIGSEGV","SIGABRT"].includes(error.signal ?? "") ? error.signal : undefined});
    if (["ENOENT", "EACCES"].includes(String(error.code))) throw new OssUploadValidationError("视频处理服务尚未就绪，请联系管理员", 503, "tool_unavailable", {cause:e});
    throw new OssUploadValidationError(`${error.killed || error.signal ? "视频处理超时" : "视频无法读取或转换"}，${advice}`, 422, error.killed || error.signal ? "tool_timeout" : "tool_failed", {cause:e});
  }
}
/** Takes the first decoded frame of the validated local MP4, never a URL. */
export async function extractScienceVideoCover(localPath: string, observe?: ObserveVideo) {
  const poster = path.join(path.dirname(localPath), "cover.jpg");
  await tool("ffmpeg", ["-nostdin", "-xerror", "-filter_threads", "1", "-threads", "1", ...safeInput, "-i", localPath,
    "-map", "0:V:0", "-frames:v", "1", "-vf", "scale=w='min(960,iw)':h='min(960,ih)':force_original_aspect_ratio=decrease,setsar=1",
    "-c:v", "mjpeg", "-q:v", "3", "-threads:v", "1", "-update", "1", poster], 12_000, observe);
  const bytes = await readFile(poster);
  if (!bytes.length || bytes.length > 4 * 1024 * 1024) throw new Error("Invalid video cover size");
  return bytes;
}

type Track = {index:number; codec_type:string; codec_name:string; pix_fmt?:string; width?:number; height?:number; profile?:string; disposition?:{attached_pic?:number}};

/** No user paths, subprocess shell, remote protocols or parallel full-file encodes. */
export async function withPlayableScienceVideo<T>(file: File, maxBytes: number, save: (localPath: string) => Promise<T>, stage?: (s: UploadStage) => void, observe?: ObserveVideo): Promise<T> {
  if (busy) throw new OssUploadValidationError("另一段视频正在处理，请稍后重新上传", 429, "video_busy");
  busy = true;
  let dir: string | undefined;
  try {
    stage?.("video_temp");
    dir = await mkdtemp(path.join(tmpdir(), "guoke-science-video-"));
    const input = path.join(dir, "source"), output = path.join(dir, "playable.mp4");
    await pipeline(Readable.fromWeb(file.stream() as NodeReadableStream<Uint8Array>), createWriteStream(input, {flags:"wx", mode:0o600}));
    stage?.("video_probe");
    const meta = JSON.parse(await tool("ffprobe", [...safeInput, "-show_entries", "stream=index,codec_type,codec_name,pix_fmt,width,height,profile:stream_disposition=attached_pic", "-of", "json", input], 12_000, observe)) as {streams: Track[]};
    const video = meta.streams.find(s => s.codec_type === "video" && !s.disposition?.attached_pic);
    const audio = meta.streams.find(s => s.codec_type === "audio");
    const codec = (v?:string) => v && ["h264","hevc","av1","vp8","vp9","mpeg4","mjpeg","prores","mpeg2video","aac","opus","mp3","vorbis","ac3","pcm_s16le","yuv420p","yuv420p10le","yuv422p","yuv444p","nv12"].includes(v) ? v : v ? "other" : undefined;
    observe?.({hasVideo:!!video, hasAudio:!!audio, videoCodec:codec(video?.codec_name), audioCodec:codec(audio?.codec_name), pixelFormat:codec(video?.pix_fmt), width:video?.width, height:video?.height});
    if (!video) throw new OssUploadValidationError(`文件没有视频画面轨道（只有声音或封面），${advice}`, 422, "no_video_track");
    if (!video.width || !video.height || video.width * video.height > 4096 * 2304) throw new OssUploadValidationError(`视频分辨率异常或过高，${advice}`, 422, "video_dimensions");
    const copy = video.codec_name === "h264" && video.pix_fmt === "yuv420p" && ["Constrained Baseline", "Baseline", "Main", "High"].includes(video.profile ?? "");
    observe?.({mode:copy ? "copy" : "transcode"});
    const options = copy ? ["-c:v", "copy"] : ["-vf", "scale=w='min(1280,iw)':h='min(1280,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2", "-c:v", "libx264", "-threads:v", "2", "-preset", "veryfast", "-crf", "24", "-pix_fmt", "yuv420p"];
    stage?.("video_encode");
    await tool("ffmpeg", ["-nostdin", "-xerror", "-filter_threads", "1", "-threads", "2", ...safeInput, "-i", input, "-map", `0:${video.index}`,
      ...(audio ? ["-map", `0:${audio.index}`] : []), ...options, ...(audio && !(audio.codec_name === "aac" && audio.profile === "LC") ? ["-c:a", "aac", "-ac", "2", "-b:a", "128k"] : ["-c:a", "copy"]),
      "-map_metadata", "-1", "-map_chapters", "-1", "-movflags", "+faststart", "-fs", String(maxBytes + 1024 * 1024), output], 100_000, observe);
    // -fs may stop the encode cleanly. Never accept a size-limited, truncated result.
    const outputBytes = (await stat(output)).size; observe?.({outputBytes});
    if (outputBytes > maxBytes) throw new OssUploadValidationError("处理后的视频超过大小限制，请压缩后重试", 413, "output_too_large");
    stage?.("video_frame");
    const frame = await tool("ffmpeg", ["-nostdin", "-xerror", "-threads", "1", ...safeInput, "-i", output, "-map", "0:V:0", "-frames:v", "1", "-vf", "scale=16:16", "-threads:v", "1", "-f", "framemd5", "-"], 12_000, observe);
    if (!/^0,\s*\d/m.test(frame)) throw new OssUploadValidationError(`没有可解码的视频画面，${advice}`, 422, "no_frame");
    return await save(output);
  } finally {
    try {if (dir) await rm(dir, {recursive:true, force:true});} finally {busy = false;}
  }
}

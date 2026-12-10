import type {ObserveVideo} from "./science-failure-log";
import type {UploadStage} from "./science-media-diagnostics";
import { createOssClient, mediaRouteUrl } from "./oss-media";

import {extractScienceVideoCover, withPlayableScienceVideo} from "./science-video";
import {OssUploadValidationError} from "./upload-error";
export {OssUploadValidationError} from "./upload-error";

/** Also limits chunked bodies whose sender omitted Content-Length. */
export async function readUploadForm(request: Request, maxBodyBytes: number): Promise<FormData> {
  if (Number(request.headers.get("content-length")) > maxBodyBytes) throw new OssUploadValidationError("文件超过大小限制", 413, "size_limit");
  if (!request.body) throw new OssUploadValidationError("上传内容为空", 400, "empty_file");
  let bytes = 0;
  const body = request.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      bytes += chunk.byteLength;
      if (bytes > maxBodyBytes) throw new OssUploadValidationError("文件超过大小限制", 413, "size_limit");
      controller.enqueue(chunk);
    },
  }));
  return new Response(body, {headers: request.headers}).formData();
}

const mimeByExtension: Record<string, string> = {
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", avif: "image/avif", bmp: "image/bmp", svg: "image/svg+xml", heic: "image/heic", heif: "image/heif",
  mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", m4v: "video/mp4", avi: "video/x-msvideo", mkv: "video/x-matroska",
  mp3: "audio/mpeg", wav: "audio/wav", m4a: "audio/mp4", ogg: "audio/ogg", flac: "audio/flac", aac: "audio/aac",
  pdf: "application/pdf", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ppt: "application/vnd.ms-powerpoint", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", txt: "text/plain",
};
const mimeAliases: Record<string, string> = {"audio/x-wav": "audio/wav", "audio/x-m4a": "audio/mp4", "image/x-ms-bmp": "image/bmp", "video/x-m4v": "video/mp4", "video/avi": "video/x-msvideo", "video/msvideo": "video/x-msvideo"};
const allowedMime = new Set([...Object.values(mimeByExtension), "audio/webm", ...Object.keys(mimeAliases)]);

function uploadMime(file: File): string {
  const declared = file.type.toLowerCase().trim();
  const inferred = mimeByExtension[file.name.split(".").at(-1)?.toLowerCase() ?? ""];
  const canonical = mimeAliases[declared] ?? declared;
  if (!declared || declared === "application/octet-stream") {
    if (inferred) return inferred;
  } else if (allowedMime.has(declared) && (!inferred || inferred === canonical || (inferred === "video/webm" && canonical === "audio/webm"))) return canonical;
  throw new OssUploadValidationError("文件类型不支持或与扩展名不一致", 400, "mime_mismatch");
}

/** Validate every file before the first object-store side effect. */
export function validateOssUpload(file: File, maxBytes: number): void {
  if (!file.name.trim() || !file.size) throw new OssUploadValidationError("请选择有效文件", 400, "empty_file");
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || file.size > maxBytes) throw new OssUploadValidationError("文件超过大小限制", 413, "size_limit");
  uploadMime(file);
}

export function validateScienceVideo(file: File): void {
  if (!uploadMime(file).startsWith("video/")) throw new OssUploadValidationError("请选择视频文件", 400, "not_video");
}

/** Only newly created keys returned by this request may be rolled back. */
export async function discardScienceUpload(key: string): Promise<void> {
  if (!/^uploads\/science-resources\/(poems|stories|supporting|covers|videos)\/[a-f0-9-]{36}-[^/]+$/u.test(key)) throw new Error("Invalid upload rollback key");
  await createOssClient().delete(key);
}

/** Private objects become readable only when a database record grants access. */
export async function persistOssUpload(file: File, {folder, maxBytes, stage, observe, videoCover}: {
  folder: string; maxBytes: number; stage?: (s: UploadStage) => void; observe?: ObserveVideo;
  videoCover?: {onFailure: (error: unknown) => void};
}): Promise<{url: string; key: string; coverUrl?: string; coverKey?: string}> {
  if (!/^(?:science-resources\/(?:poems|stories|supporting|covers|videos)|science-resource-covers|student-works\/[a-zA-Z0-9_-]{1,160})$/u.test(folder)) throw new OssUploadValidationError("文件保存路径无效");
  if (!file.name.trim() || !file.size) throw new OssUploadValidationError("请选择有效文件", 400, "empty_file");
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || file.size > maxBytes) throw new OssUploadValidationError("文件超过大小限制", 413, "size_limit");
  const contentType = uploadMime(file);
  const originalName = file.name.replace(/[^a-zA-Z0-9\u4e00-\u9fff._-]/gu, "-").slice(-120) || "upload";
  const scienceVideo = folder.startsWith("science-resources/") && contentType.startsWith("video/");
  const name = scienceVideo ? `${originalName.replace(/\.[^.]*$/u, "") || "video"}.mp4` : originalName;
  const key = `uploads/${folder}/${crypto.randomUUID()}-${name}`;
  const headers = {"Content-Type": scienceVideo ? "video/mp4" : contentType, "x-oss-object-acl": "private", "x-oss-forbid-overwrite": "true"};
  let coverKey: string | undefined;
  if (scienceVideo) {
    await withPlayableScienceVideo(file, maxBytes, async localPath => {
      stage?.("oss_put");
      const client = createOssClient();
      await client.put(key, localPath, {headers, timeout: 120_000});
      if (folder === "science-resources/videos" && videoCover) {
        stage?.("video_cover");
        try {
          const bytes = await extractScienceVideoCover(localPath, observe);
          const posterKey = `uploads/science-resources/covers/${crypto.randomUUID()}-video-cover.jpg`;
          await client.put(posterKey, bytes, {headers: {...headers, "Content-Type": "image/jpeg"}, timeout: 12_000});
          coverKey = posterKey;
        } catch (error) {
          videoCover.onFailure(error);
        }
      }
    }, stage, observe);
  } else {
    const bytes = Buffer.from(await file.arrayBuffer());
    stage?.("oss_put");
    await createOssClient().put(key, bytes, {headers});
  }
  return {url: mediaRouteUrl(key), key, ...(coverKey ? {coverKey, coverUrl: mediaRouteUrl(coverKey)} : {})};
}

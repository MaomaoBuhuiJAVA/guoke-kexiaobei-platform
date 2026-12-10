import {diagnosticMessage, reportMediaIssue} from "./science-media-diagnostics-client";
import {isDiagnosticId, type MediaIssue} from "./science-media-diagnostics";
import {MAX_SCIENCE_UPLOAD_BYTES, type UploadProgress} from "./science-upload-policy";

function statusMessage(status: number) {
  if (status === 413) return "服务器拒绝了文件大小，请压缩视频后重试（每个文件最多 100 MB）";
  if ([408, 504].includes(status)) return "服务器等待上传或处理超时，请重试或压缩视频";
  if (status === 401) return "登录已过期，请重新登录后上传";
  if (status === 429) return "操作过于频繁，请稍后重试";
  return "文件暂时无法上传，请稍后重试";
}

type Folder = "poems" | "stories" | "supporting" | "covers" | "videos";
type OnProgress = (progress: UploadProgress) => void;

export async function uploadScienceMaterial(file: File, folder: Folder, onProgress: OnProgress): Promise<string> {
  return (await upload(file, folder, onProgress)).url;
}

export function uploadScienceVideoWithCover(file: File, onProgress: OnProgress) {
  return upload(file, "videos", onProgress, true);
}

/** Browser transfer and server persistence are distinct phases. Never retry a POST blindly. */
function upload(file: File, folder: Folder, onProgress: OnProgress, videoCover = false): Promise<{url: string; coverUrl?: string}> {
  const id = crypto.randomUUID();
  if (!file.size || file.size > MAX_SCIENCE_UPLOAD_BYTES) {
    reportMediaIssue(id, !file.size ? "upload_empty" : "upload_too_large", 0, {folder,bytes:file.size});
    return Promise.reject(new Error(diagnosticMessage(!file.size ? "请选择非空文件" : "每个文件最多 100 MB，请压缩后重试", id)));
  }
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/science-resources/upload");
    xhr.setRequestHeader("X-Science-Upload-Id", id);
    let settled = false, progress = 0; const started=Date.now();
    let timer: ReturnType<typeof setTimeout>, saving = false;
    const watchdog = (ms: number) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        fail(saving ? "服务器处理文件超时，请压缩视频后重试" : "上传长时间没有进展，请检查网络后重试", saving ? "save_timeout" : "transfer_stalled");
        xhr.abort();
      }, ms);
    };
    const finishSending = () => {
      if (!settled && !saving) {progress=100; saving = true; onProgress("saving"); watchdog(5 * 60_000);}
    };
    xhr.upload.onprogress = e => {
      if (settled || saving) return;
      if (e.lengthComputable && e.total > 0 && e.loaded >= e.total) {finishSending(); return;}
      watchdog(90_000);
      if (e.lengthComputable && e.total > 0) progress=Math.floor(100*e.loaded/e.total);
      onProgress(e.lengthComputable && e.total > 0 ? Math.floor(100 * e.loaded / e.total) : null);
    };
    xhr.upload.onload = finishSending;
    const fail = (message: string, issue?: MediaIssue, traceId = id) => {
      if (settled) return;
      settled = true; clearTimeout(timer);
      if (issue) reportMediaIssue(traceId, issue, xhr.status || 0, {folder,bytes:file.size,progress,saving,elapsedMs:Date.now()-started});
      reject(new Error(diagnosticMessage(message, traceId)));
    };
    xhr.onerror = () => fail("网络连接中断，未能确认文件已保存，请检查网络后重试", "upload_network");
    xhr.onabort = () => fail("上传已取消", "upload_cancelled");
    xhr.onload = () => {
      if (settled) return;
      clearTimeout(timer);
      let result: {url?: unknown; coverUrl?: unknown; error?: unknown} | null = null;
      try {result = JSON.parse(xhr.responseText);} catch { /* Gateways can return HTML. */ }
      if (xhr.status < 200 || xhr.status >= 300 || typeof result?.url !== "string" || !result.url.startsWith("/api/media/uploads/science-resources/")) {
        const responseId = xhr.getResponseHeader("X-Science-Upload-Id");
        fail(typeof result?.error === "string" ? result.error : statusMessage(xhr.status),
          xhr.status >= 200 && xhr.status < 300 ? "invalid_response" : isDiagnosticId(responseId) ? undefined : "gateway_response",
          isDiagnosticId(responseId) ? responseId : id); return;
      }
      const coverUrl = videoCover && typeof result.coverUrl === "string" &&
        /^\/api\/media\/uploads\/science-resources\/covers\/[a-f0-9-]{36}-video-cover\.jpg$/u.test(result.coverUrl)
        ? result.coverUrl : undefined;
      settled = true; onProgress(100); resolve({url: result.url, coverUrl});
    };
    const form = new FormData(); form.set("file", file); form.set("folder", folder);
    if (videoCover) form.set("videoCover", "1");
    onProgress(0); watchdog(90_000);
    try {xhr.send(form);} catch {fail("无法开始上传，请检查网络后重试", "upload_start_failed");}
  });
}

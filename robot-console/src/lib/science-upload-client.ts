import {captureSiteError,noteErrorAction,requestErrorTraceId,withErrorTrace} from "./site-error-report-client";
import {errorStageHeader,isErrorStage,type ErrorIssue} from "./site-error-report";
import {isDiagnosticId} from "./science-media-diagnostics";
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
  if (!file.size || file.size > MAX_SCIENCE_UPLOAD_BYTES) {
    return Promise.reject(new Error(!file.size ? "请选择非空文件" : "每个文件最多 100 MB，请压缩后重试"));
  }
  const id = requestErrorTraceId();
  noteErrorAction("upload","upload_start");
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/science-resources/upload");
    if (id) xhr.setRequestHeader("X-Science-Upload-Id", id);
    let settled = false;
    let timer: ReturnType<typeof setTimeout>, saving = false;
    const watchdog = (ms: number) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        fail(saving ? "服务器处理文件超时，请压缩视频后重试" : "上传长时间没有进展，请检查网络后重试", "timeout");
        xhr.abort();
      }, ms);
    };
    const finishSending = () => {
      if (!settled && !saving) {saving = true; noteErrorAction("upload","upload_save"); onProgress("saving"); watchdog(5 * 60_000);}
    };
    xhr.upload.onprogress = e => {
      if (settled || saving) return;
      if (e.lengthComputable && e.total > 0 && e.loaded >= e.total) {finishSending(); return;}
      watchdog(90_000);
      onProgress(e.lengthComputable && e.total > 0 ? Math.floor(100 * e.loaded / e.total) : null);
    };
    xhr.upload.onload = finishSending;
    const fail = (message: string, issue?: ErrorIssue, traceId = id, stage = saving ? "save" : "transfer") => {
      if (settled) return;
      settled = true; clearTimeout(timer);
      const status = xhr.status;
      const reportId = issue ? captureSiteError({feature:"upload", stage, issue, traceId,
        ...(status >= 400 && status <= 599 ? {status} : {})}) : undefined;
      reject(new Error(withErrorTrace(message, reportId)));
    };
    xhr.onerror = () => fail("网络连接中断，未能确认文件已保存，请检查网络后重试", "network");
    xhr.onabort = () => fail("上传已取消");
    xhr.onload = () => {
      if (settled) return;
      clearTimeout(timer);
      let result: {url?: unknown; coverUrl?: unknown; error?: unknown} | null = null;
      try {result = JSON.parse(xhr.responseText);} catch { /* Gateways can return HTML. */ }
      if (xhr.status < 200 || xhr.status >= 300 || typeof result?.url !== "string" || !result.url.startsWith("/api/media/uploads/science-resources/")) {
        const responseId = xhr.getResponseHeader("X-Science-Upload-Id");
        const stage = xhr.getResponseHeader(errorStageHeader);
        const issue = [408,504].includes(xhr.status) ? "timeout" : xhr.status >= 500 ? "server" :
          xhr.status >= 200 && xhr.status < 300 ? "invalid" : undefined;
        fail(typeof result?.error === "string" ? result.error : statusMessage(xhr.status),issue,
          isDiagnosticId(responseId) ? responseId : id,isErrorStage("upload",stage) ? stage : undefined);
        return;
      }
      const coverUrl = videoCover && typeof result.coverUrl === "string" &&
        /^\/api\/media\/uploads\/science-resources\/covers\/[a-f0-9-]{36}-video-cover\.jpg$/u.test(result.coverUrl)
        ? result.coverUrl : undefined;
      settled = true; onProgress(100); resolve({url: result.url, coverUrl});
    };
    const form = new FormData(); form.set("file", file); form.set("folder", folder);
    if (videoCover) form.set("videoCover", "1");
    onProgress(0); watchdog(90_000);
    try {xhr.send(form);} catch {fail("无法开始上传，请检查网络后重试", "network");}
  });
}

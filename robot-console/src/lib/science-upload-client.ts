import {MAX_SCIENCE_UPLOAD_BYTES, type UploadProgress} from "./science-upload-policy";

function statusMessage(status: number) {
  if (status === 413) return "服务器拒绝了文件大小，请压缩视频后重试（每个文件最多 100 MB）";
  if ([408, 504].includes(status)) return "服务器等待上传或处理超时，请重试或压缩视频";
  if (status === 401) return "登录已过期，请重新登录后上传";
  if (status === 429) return "操作过于频繁，请稍后重试";
  return "文件暂时无法上传，请稍后重试";
}

/** Browser transfer and server persistence are distinct phases. Never retry a POST blindly. */
export function uploadScienceMaterial(file: File, folder: "poems" | "stories" | "supporting" | "covers" | "videos", onProgress: (progress: UploadProgress) => void): Promise<string> {
  if (!file.size || file.size > MAX_SCIENCE_UPLOAD_BYTES) return Promise.reject(new Error(!file.size ? "请选择非空文件" : "每个文件最多 100 MB，请压缩后重试"));
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/science-resources/upload");
    let timer: ReturnType<typeof setTimeout>, saving = false;
    const watchdog = (ms: number) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        reject(new Error(saving ? "服务器处理文件超时，请压缩视频后重试" : "上传长时间没有进展，请检查网络后重试"));
        xhr.abort();
      }, ms);
    };
    const finishSending = () => {
      if (!saving) {saving = true; onProgress("saving"); watchdog(5 * 60_000);}
    };
    xhr.upload.onprogress = e => {
      if (saving) return;
      if (e.lengthComputable && e.total > 0 && e.loaded >= e.total) {finishSending(); return;}
      watchdog(90_000);
      onProgress(e.lengthComputable && e.total > 0 ? Math.floor(100 * e.loaded / e.total) : null);
    };
    xhr.upload.onload = finishSending;
    const fail = (message: string) => {clearTimeout(timer); reject(new Error(message));};
    xhr.onerror = () => fail("网络连接中断，未能确认文件已保存，请检查网络后重试");
    xhr.onabort = () => fail("上传已取消");
    xhr.onload = () => {
      clearTimeout(timer);
      let result: {url?: unknown; error?: unknown} | null = null;
      try {result = JSON.parse(xhr.responseText);} catch { /* Gateways can return HTML. */ }
      if (xhr.status < 200 || xhr.status >= 300 || typeof result?.url !== "string" || !result.url.startsWith("/api/media/uploads/science-resources/")) {
        fail(typeof result?.error === "string" ? result.error : statusMessage(xhr.status)); return;
      }
      onProgress(100); resolve(result.url);
    };
    const form = new FormData(); form.set("file", file); form.set("folder", folder);
    onProgress(0); watchdog(90_000);
    try {xhr.send(form);} catch {fail("无法开始上传，请检查网络后重试");}
  });
}

import {type MediaIssue} from "./science-media-diagnostics";

// Reporting is best effort: an offline browser cannot guarantee a server record.
export function reportMediaIssue(id: string, issue: MediaIssue, status = 0, context?: Record<string,unknown>) {
  try {
    void fetch("/api/science-resources/media-diagnostics", {method: "POST", credentials: "omit", keepalive: true,
      headers: {"Content-Type": "application/json"}, body: JSON.stringify({id, issue, status, context})}).catch(() => {});
  } catch { /* Diagnostics must not hide the original error. */ }
}
export function diagnosticMessage(message: string, id: string) {return `${message}（排查编号：${id}）`;}
export function playbackFailure(noPicture: boolean, code?: number, media?: HTMLVideoElement) {
  const reasons = ["playback_unknown", "playback_aborted", "playback_network", "playback_decode", "playback_unsupported"] as const;
  const id = crypto.randomUUID();
  reportMediaIssue(id, noPicture ? "playback_no_picture" : reasons[code ?? 0] ?? "playback_unknown", 0, media ? {
    errorCode:code, readyState:media.readyState, networkState:media.networkState, width:media.videoWidth, height:media.videoHeight,
    positionSec:Math.floor(media.currentTime), assetId:media.currentSrc.match(/\/uploads\/science-resources\/[a-z]+\/([a-f0-9-]{36})-/)?.[1],
  } : undefined);
  return diagnosticMessage(noPicture ? "当前浏览器未能解出画面，请用其他浏览器打开，或联系投稿人重新上传原视频。" : "无法播放视频，请检查网络或换一个浏览器重试。", id);
}

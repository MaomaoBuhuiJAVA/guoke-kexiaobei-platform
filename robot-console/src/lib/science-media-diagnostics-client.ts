import {captureSiteError,withErrorTrace} from "./site-error-report-client";
import type {ErrorIssue} from "./site-error-report";

export function playbackFailure(noPicture: boolean, code?: number) {
  const issues: Record<number,ErrorIssue> = {2:"media_network",3:"media_decode",4:"media_unsupported"};
  // Code 1 is an intentional abort. Do not capture source URLs, asset IDs or playback positions.
  const id = noPicture || code !== 1 ? captureSiteError({feature:"video",stage:"play",issue:noPicture ? "media_no_picture" : issues[code ?? 0] ?? "media_unknown"}) : undefined;
  return withErrorTrace(noPicture ? "当前浏览器未能解出画面，请用其他浏览器打开，或联系投稿人重新上传原视频。" : "无法播放视频，请检查网络或换一个浏览器重试。",id);
}

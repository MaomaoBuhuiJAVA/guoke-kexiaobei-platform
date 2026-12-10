// Shared vocabulary; never include a file name, URL, UA, or exception message in telemetry.
export const mediaIssueTypes = [
  "upload_empty", "upload_too_large", "upload_network", "upload_cancelled", "upload_start_failed",
  "transfer_stalled", "save_timeout", "gateway_response", "invalid_response",
  "playback_no_picture", "playback_aborted", "playback_network", "playback_decode", "playback_unsupported", "playback_unknown",
] as const;
export type MediaIssue = typeof mediaIssueTypes[number];
export const isDiagnosticId = (v: unknown): v is string => typeof v === "string" && v.length === 36 && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u.test(v);
export type UploadStage = "authorize" | "rate_limit" | "multipart" | "validate" | "video_temp" | "video_probe" | "video_encode" | "video_frame" | "video_cover" | "oss_put";

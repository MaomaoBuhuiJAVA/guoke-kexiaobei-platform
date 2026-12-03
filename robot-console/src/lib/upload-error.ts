export class OssUploadValidationError extends Error {
  constructor(message: string, public readonly status = 400, public readonly reason: "validation" | "size_limit" | "empty_file" | "mime_mismatch" | "not_video" | "no_video_track" | "video_dimensions" | "video_busy" | "tool_unavailable" | "tool_timeout" | "tool_failed" | "output_too_large" | "no_frame" = "validation", options?: ErrorOptions) {super(message, options); this.name = "OssUploadValidationError";}
}

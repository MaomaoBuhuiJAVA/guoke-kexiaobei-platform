export class OssUploadValidationError extends Error {
  constructor(message: string, public readonly status = 400, public readonly reason: "validation" | "no_video_track" | "video_dimensions" | "video_busy" | "tool_unavailable" | "tool_timeout" | "tool_failed" | "output_too_large" | "no_frame" = "validation") {super(message); this.name = "OssUploadValidationError";}
}

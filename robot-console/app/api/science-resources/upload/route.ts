import {MAX_SCIENCE_UPLOAD_BYTES as MAX_UPLOAD_BYTES} from "@/lib/science-upload-policy";
import {authorizeScienceWrite} from "@/lib/science-write-access";
import {isDiagnosticId, type UploadStage} from "@/lib/science-media-diagnostics";
import {NextResponse} from "next/server";
import {checkPublicRateLimit} from "@/lib/public-rate-limit";
import {persistOssUpload, readUploadForm, OssUploadValidationError, validateScienceVideo} from "@/lib/oss-upload";

export const runtime = "nodejs";
export const maxDuration = 300;
const folders = new Set(["poems", "stories", "supporting", "covers", "videos"]);
const safeCodes = new Set(["AccessDenied", "RequestTimeout", "ConnectionTimeoutError", "ConnectionTimeout", "TimeoutError", "ECONNRESET", "ETIMEDOUT", "EAI_AGAIN", "ENOENT", "EACCES", "ENOSPC", "SlowDown", "ServiceUnavailable", "NoSuchBucket", "InvalidAccessKeyId", "SignatureDoesNotMatch"]);
function reasonFor(error: unknown) {
  if (error instanceof OssUploadValidationError) return error.reason;
  if (error && typeof error === "object") {
    for (const value of ["code" in error && error.code, "name" in error && error.name]) {
      if (typeof value === "string" && safeCodes.has(value)) return value;
    }
  }
  return "unclassified";
}

export async function POST(request: Request) {
  const supplied = request.headers.get("X-Science-Upload-Id");
  const id = isDiagnosticId(supplied) ? supplied : crypto.randomUUID();
  const started = Date.now();
  let stage: UploadStage = "authorize", folder: string | undefined, bytes: number | undefined;
  function finish(response: Response, reason: string) {
    response.headers.set("X-Science-Upload-Id", id);
    response.headers.set("Cache-Control", "no-store");
    if (!response.ok) console.warn(JSON.stringify({event:"science_upload_failure", id, stage, reason, status:response.status, elapsedMs:Date.now()-started, folder, bytes}));
    return response;
  }
  try {
    const denied = await authorizeScienceWrite(request, "upload", 20);
    if (denied) return finish(denied, denied.status === 503 ? "auth_unavailable" : denied.status === 429 ? "rate_limited" : "auth_denied");
    stage = "rate_limit";
    const limited = checkPublicRateLimit(request, "science-material-upload", 20);
    if (limited) return finish(limited, "rate_limited");
    stage = "multipart";
    const form = await readUploadForm(request, MAX_UPLOAD_BYTES + 64 * 1024);
    stage = "validate";
    const file = form.get("file"), value = form.get("folder");
    if (!(file instanceof File) || typeof value !== "string" || !folders.has(value)) return finish(NextResponse.json({error:"请选择有效文件及资料类型"}, {status:400}), "invalid_fields");
    folder = value; bytes = file.size;
    if (folder === "videos") validateScienceVideo(file);
    const stored = await persistOssUpload(file, {folder:`science-resources/${folder}`, maxBytes:MAX_UPLOAD_BYTES, stage:s => {stage = s;}});
    return finish(NextResponse.json({url:stored.url}, {status:201}), "saved");
  } catch (error) {
    const status = error instanceof OssUploadValidationError ? error.status : stage === "multipart" ? 400 : 503;
    const message = error instanceof OssUploadValidationError ? error.message : stage === "multipart" ? "上传请求格式无效" : "文件暂时无法保存，请稍后重试";
    return finish(NextResponse.json({error:message}, {status}), reasonFor(error));
  }
}

import {MAX_SCIENCE_UPLOAD_BYTES as MAX_UPLOAD_BYTES} from "@/lib/science-upload-policy";
import {authorizeScienceWrite} from "@/lib/science-write-access";
import {uploadTrace} from "@/lib/science-failure-log";
import {errorStageHeader,isErrorStage} from "@/lib/site-error-report";
import {isDiagnosticId} from "@/lib/science-media-diagnostics";
import {NextResponse} from "next/server";
import {checkPublicRateLimit} from "@/lib/public-rate-limit";
import {persistOssUpload, readUploadForm, OssUploadValidationError, validateScienceVideo} from "@/lib/oss-upload";

export const runtime = "nodejs";
export const maxDuration = 300;
const folders = new Set(["poems", "stories", "supporting", "covers", "videos"]);
export async function POST(request: Request) {
  const supplied = request.headers.get("X-Science-Upload-Id");
  const id = isDiagnosticId(supplied) ? supplied : crypto.randomUUID();
  const trace = uploadTrace(id,"upload"); let authError:unknown;
  function finish(response: Response, reason?: string, error?: unknown) {
    response.headers.set("X-Science-Upload-Id", id);
    response.headers.set("Cache-Control", "no-store");
    if (!response.ok) {
      trace.fail(response.status, reason, error);
      if (isErrorStage("upload",trace.current)) response.headers.set(errorStageHeader,trace.current);
    }
    return response;
  }
  try {
    const denied = await authorizeScienceWrite(request, "upload", 20, e=>{authError=e;});
    if (denied) return finish(denied, denied.status === 503 ? "auth_unavailable" : denied.status === 429 ? "rate_limited" : "auth_denied", authError);
    trace.step("rate_limit");
    const limited = checkPublicRateLimit(request, "science-material-upload", 20);
    if (limited) return finish(limited, "rate_limited");
    trace.step("multipart");
    const form = await readUploadForm(request, MAX_UPLOAD_BYTES + 64 * 1024);
    trace.step("validate");
    const file = form.get("file"), value = form.get("folder");
    if (!(file instanceof File) || typeof value !== "string" || !folders.has(value)) return finish(NextResponse.json({error:"请选择有效文件及资料类型"}, {status:400}), "invalid_fields");
    const folder = value; trace.file(folder,file.size);
    if (folder === "videos") validateScienceVideo(file);
    const stored = await persistOssUpload(file, {
      folder:`science-resources/${folder}`, maxBytes:MAX_UPLOAD_BYTES, stage:trace.step, observe:trace.observe,
      videoCover: folder === "videos" && form.get("videoCover") === "1" ? {
        onFailure: error => trace.fail(201, "video_cover_fallback", error),
      } : undefined,
    });
    return finish(NextResponse.json({url:stored.url, coverUrl:stored.coverUrl}, {status:201}), "saved");
  } catch (error) {
    const status = error instanceof OssUploadValidationError ? error.status : trace.current === "multipart" ? 400 : 503;
    const message = error instanceof OssUploadValidationError ? error.message : trace.current === "multipart" ? "上传请求格式无效" : "文件暂时无法保存，请稍后重试";
    return finish(NextResponse.json({error:message}, {status}), undefined, error);
  }
}

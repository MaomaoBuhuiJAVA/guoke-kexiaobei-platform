import {OssUploadValidationError} from "./upload-error";
import type {UploadStage} from "./science-media-diagnostics";

// Projection, not general-purpose redaction: SDK errors can contain signed URLs,
// subprocess errors include command lines, and Prisma messages can contain rows.
const knownCodes = new Set("AccessDenied RequestTimeout ConnectionTimeoutError ConnectionTimeout TimeoutError ECONNRESET ETIMEDOUT EAI_AGAIN ENOTFOUND ECONNREFUSED ENOENT EACCES ENOSPC EPIPE EIO EMFILE ENOMEM SlowDown ServiceUnavailable NoSuchBucket InvalidAccessKeyId SignatureDoesNotMatch RequestTimeTooSkewed InternalError NoSuchKey ERR_CHILD_PROCESS_STDIO_MAXBUFFER UND_ERR_SOCKET UND_ERR_CONNECT_TIMEOUT AbortError".split(" "));
const classes = new Set("Error TypeError SyntaxError RangeError AggregateError DOMException OssUploadValidationError PrismaClientKnownRequestError PrismaClientInitializationError PrismaClientUnknownRequestError".split(" "));
const signatures: [RegExp, string][] = [
  [/moov atom not found/i,"missing_mp4_index"], [/invalid data found when processing input/i,"invalid_media_data"],
  [/could not find codec parameters/i,"missing_codec_parameters"], [/(decoder|encoder).*not found|unknown (decoder|encoder)/i,"codec_unavailable"],
  [/error (initializing|opening).*encoder/i,"encoder_init_failed"], [/invalid nal|error submitting.*(packet|frame)|corrupt.*frame/i,"damaged_bitstream"],
  [/no space left on device/i,"disk_full"], [/permission denied/i,"permission_denied"], [/cannot allocate memory/i,"out_of_memory"],
  [/format not on whitelist|not on whitelist/i,"input_format_disallowed"], [/oss credentials are not configured/i,"oss_configuration_missing"],
  [/multipart|formdata|form-data/i,"multipart_parse"], [/fetch failed/i,"upstream_fetch_failed"],
];
const object = (v: unknown): Record<string, unknown> => v && typeof v === "object" ? v as Record<string,unknown> : {};
function safeCode(v: unknown) { return typeof v === "string" && (knownCodes.has(v) || /^P[12]\d{3}$/.test(v)) ? v : undefined; }
export function upstreamRequestId(v: unknown) {return typeof v === "string" && /^[a-f\d]{16,64}$/i.test(v) ? v : undefined;}
export function describeFailure(input: unknown, depth = 0): Record<string,unknown> {
  const e = object(input), res = object(e.res), code = safeCode(e.code) ?? safeCode(e.errorCode) ?? safeCode(e.name);
  const status = e.status ?? e.statusCode ?? res.status ?? res.statusCode;
  const text = [e.message,e.stderr].filter((s): s is string => typeof s === "string").map(s=>s.slice(0,131072)).join("\n");
  // Stack header is the original message. Accept only V8 call sites in code, never arbitrary paths or arguments.
  const frames = typeof e.stack === "string" ? e.stack.split("\n").slice(1).filter(l=>/^\s+at /.test(l)).map(l=>l.replaceAll("\\","/").match(/(?:^|[\s(/])((?:\.next\/server\/|src\/lib\/|app\/api\/|node:internal\/|node_modules\/(?:ali-oss|undici|@prisma)\/)[a-zA-Z0-9_./@\[\]-]+:\d+:\d+)\)?$/)?.[1]).filter(Boolean).slice(0,5) : [];
  return {type: typeof e.name === "string" && classes.has(e.name) ? e.name : code ?? "UnknownError", code,
    upstreamStatus: typeof status === "number" && status >= 100 && status <= 599 && !(input instanceof OssUploadValidationError) ? status : undefined,
    upstreamRequestId: upstreamRequestId(e.requestId ?? object(res.headers)["x-oss-request-id"]),
    signatures: signatures.filter(([rx])=>rx.test(text)).map(([,tag])=>tag), frames,
    cause: depth < 2 && e.cause && e.cause !== input ? describeFailure(e.cause, depth+1) : undefined};
}

export type VideoFacts = {videoCodec?:string; audioCodec?:string; pixelFormat?:string; width?:number; height?:number; hasVideo?:boolean; hasAudio?:boolean; mode?:"copy"|"transcode"; outputBytes?:number; tool?:"ffprobe"|"ffmpeg"; timeoutMs?:number; exitCode?:number; signal?:string};
export type ObserveVideo = (facts: VideoFacts) => void;
export const buildCommit = process.env.GUOKE_DIAGNOSTIC_BUILD?.match(/^[a-f0-9]{40}$/)?.[0];
export function uploadTrace(id: string, endpoint: "upload" | "submission") {
  const start = Date.now(), stageMs: Partial<Record<string, number>> = {}, video: VideoFacts = {};
  let stage: UploadStage | "db_insert" | "rollback" = "authorize", since=start, folder:string|undefined, bytes:number|undefined;
  const clock = () => {const now=Date.now(); stageMs[stage]=(stageMs[stage]??0)+Math.max(0,now-since); since=now;};
  return {get current(){return stage;}, step:(next:typeof stage)=>{clock();stage=next;}, file:(f:string,b:number)=>{folder=f;bytes=b;},
    observe:(facts:VideoFacts)=>{Object.assign(video,facts);},
    fail(status:number, reason:string|undefined, error?:unknown){clock(); const detail = error === undefined ? undefined : describeFailure(error);
      console.warn(JSON.stringify({event:"science_upload_failure",version:2,build:buildCommit,id,endpoint,stage,status,reason:reason ?? (error instanceof OssUploadValidationError ? error.reason : detail?.code ?? (detail?.signatures as string[])?.[0] ?? detail?.type ?? "unknown"),elapsedMs:Date.now()-start,stageMs,folder,bytes,video:Object.keys(video).length ? video : undefined,detail}));
    }};
}

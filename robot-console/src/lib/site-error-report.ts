import {isDiagnosticId} from "./science-media-diagnostics";

export const errorFeatures = {
  auth: {label:"登录与账号", stages:["request","credentials","session","sms"], actions:["auth_open","login_submit","sms_login_submit","account_submit"]},
  chat: {label:"科小贝问答", stages:["request","reply"], actions:["chat_open","message_send","voice_send"]},
  upload: {label:"科学资源上传", stages:["transfer","save","authorize","rate_limit","multipart","validate","video_temp","video_probe","video_encode","video_frame","oss_put","db_insert"], actions:["upload_start","upload_save"]},
  video: {label:"科学资源视频", stages:["play"], actions:["video_open","video_play"]},
  runtime: {label:"网站页面", stages:["render","script","promise"], actions:["home_open","auth_open","lab_open","game_open","admin_open","page_open"]},
} as const;

export const errorIssues = {
  server:"服务异常", network:"网络中断", timeout:"处理超时", invalid:"响应异常", upload_validation:"文件校验失败", media_no_picture:"无画面", media_network:"视频网络异常", media_decode:"视频解码失败", media_unsupported:"播放格式不支持", media_unknown:"播放异常", type_error:"类型异常", reference_error:"引用异常", syntax_error:"语法异常", range_error:"范围异常", runtime_error:"页面运行异常",
} as const;

export const errorActions = {
  auth_open:"打开账号页面", login_submit:"提交密码登录", sms_login_submit:"提交验证码登录", account_submit:"提交账号操作", chat_open:"打开科小贝", message_send:"发送问答请求", voice_send:"发送语音问答请求", upload_start:"提交科学资源上传", upload_save:"进入服务端保存", video_open:"打开视频", video_play:"尝试播放视频", home_open:"打开首页", lab_open:"打开资源库", game_open:"打开科学乐园", admin_open:"打开管理页", page_open:"打开网站页面",
} as const;

export const errorStages: Record<string,string> = {
  request:"请求", credentials:"验证账号", session:"建立会话", sms:"校验验证码", reply:"生成或接收回复", transfer:"传输文件", save:"保存文件", authorize:"验证上传权限", rate_limit:"上传频率检查", multipart:"解析上传内容", validate:"校验文件", video_temp:"准备视频", video_probe:"分析视频", video_encode:"转码视频", video_frame:"检查画面", oss_put:"保存到对象存储", db_insert:"写入投稿记录", play:"播放", render:"页面渲染", script:"脚本执行", promise:"异步任务",
};

export type ErrorFeature = keyof typeof errorFeatures;
export type ErrorAction = keyof typeof errorActions;
export type ErrorIssue = keyof typeof errorIssues;
export type ErrorLocation = {line:number; column:number};
export type ErrorReport = {id:string; traceId:string; feature:ErrorFeature; stage:string; issue:ErrorIssue; actions:ErrorAction[]; status?:number; location?:ErrorLocation};
export const errorTraceHeader = "x-guoke-error-id";
export const errorStageHeader = "x-guoke-error-stage";
export const maxErrorActions = 6;
const allowedKeys = new Set(["id","traceId","feature","stage","issue","actions","status","location"]);
const own = (record: object, key: unknown): key is string => typeof key === "string" && Object.prototype.hasOwnProperty.call(record, key);
const object = (input: unknown): input is Record<string,unknown> => !!input && typeof input === "object" && !Array.isArray(input);
const integer = (value: unknown, min: number, max: number): value is number => typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;

export function isErrorStage(feature: ErrorFeature, value: unknown): value is string {
  return typeof value === "string" && (errorFeatures[feature].stages as readonly string[]).includes(value);
}
export function isErrorAction(feature: ErrorFeature, value: unknown): value is ErrorAction {
  return typeof value === "string" && (errorFeatures[feature].actions as readonly string[]).includes(value);
}
function locationFrom(value: unknown): ErrorLocation | undefined {
  if (!object(value) || Object.keys(value).length !== 2 || !integer(value.line,1,1000000) || !integer(value.column,1,1000000)) return;
  return {line:value.line,column:value.column};
}
export function siteRuntimeLocation(filename: string, origin: string, line: unknown, column: unknown) {
  try {
    const url = new URL(filename);
    if (url.origin === origin && !url.search && !url.hash && !url.username && !url.password && /^\/_next\/static\/chunks\/[a-zA-Z0-9_~./\[\]()%+-]{1,180}\.js$/u.test(url.pathname)) return locationFrom({line,column});
  } catch { /* Unknown or cross-origin script. */ }
}
export function parseErrorReport(input: unknown): ErrorReport | null {
  if (!object(input) || Object.keys(input).some(key => !allowedKeys.has(key))) return null;
  const {id,traceId,feature,stage,issue,actions,status,location} = input;
  if (!isDiagnosticId(id) || !isDiagnosticId(traceId) || !own(errorFeatures,feature) || !own(errorIssues,issue)) return null;
  const safeFeature = feature as ErrorFeature;
  if (!isErrorStage(safeFeature,stage) || !Array.isArray(actions) || actions.length > maxErrorActions || actions.some(action => !isErrorAction(safeFeature,action))) return null;
  if (status !== undefined && !integer(status,400,599)) return null;
  const safeLocation = location === undefined ? undefined : locationFrom(location);
  if (location !== undefined && (safeFeature !== "runtime" || !safeLocation)) return null;
  return {id,traceId,feature:safeFeature,stage,issue:issue as ErrorIssue,actions:[...actions],...(status !== undefined ? {status} : {}),...(safeLocation ? {location:safeLocation} : {})};
}
export function reportRetentionStart(now = new Date()) {
  return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
}

export function chatFailureIssue(result: {kind:string;code?:string}|null|undefined): ErrorIssue|undefined {
  if (result?.kind !== "degraded" && result?.kind !== "error") return;
  if (result.code === "model_unavailable" || result.code === "generation_failed") return "server";
  if (result.code === "invalid_result") return "invalid";
}

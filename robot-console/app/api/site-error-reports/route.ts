import {isIP} from "node:net";
import {AuthRequestError,authReply,readAuthJson} from "@/lib/auth-request";
import {checkPublicRateLimit} from "@/lib/public-rate-limit";
import {parseErrorReport} from "@/lib/site-error-report";
import {saveSiteErrorReport} from "@/lib/site-error-report-store";

const hour = 60 * 60_000;
export async function POST(request: Request) {
  if (!request.headers.get("origin")) return authReply({error:"请从本网站提交故障报告。"},403);
  try {
    const report = parseErrorReport(await readAuthJson(request,2048));
    if (!report) return authReply({error:"故障报告格式无效。"},400);
    // Nginx overwrites X-Real-IP; never accept a caller-provided forwarded chain.
    const ip = request.headers.get("x-real-ip")?.trim() ?? "";
    const client = new Request(request.url,{headers:{"x-real-ip":isIP(ip) ? ip : "unknown"}});
    const limited = checkPublicRateLimit(client,"site-error-client",12,hour)
      ?? checkPublicRateLimit(new Request(request.url),"site-error-global",180,hour);
    if (limited) return limited;
    await saveSiteErrorReport(report);
    return authReply({ok:true},201);
  } catch (error) {
    if (error instanceof AuthRequestError) return authReply({error:error.status === 403 ? "请从本网站提交故障报告。" : "故障报告格式无效或过长。"},error.status);
    console.warn(JSON.stringify({event:"site_error_report_store_failed"}));
    return authReply({error:"暂未送达意见箱。"},503);
  }
}

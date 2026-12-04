import {isIP} from "node:net";
import {AuthRequestError, authReply, readAuthJson} from "@/lib/auth-request";
import {prisma} from "@/lib/prisma";
import {checkPublicRateLimit} from "@/lib/public-rate-limit";

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const hour = 60 * 60 * 1000;

export async function POST(request: Request) {
  if (!request.headers.has("origin")) return authReply({error: "请从本网站提交建议。"}, 403);
  try {
    const {id, text} = await readAuthJson(request, 8192);
    const message = typeof text === "string" ? text.trim() : "";
    if (typeof id !== "string" || !uuid.test(id) || id.length !== 36 || !message || message.length > 1000 || /[\0\uD800-\uDFFF]/u.test(message)) {
      return authReply({error: "请填写 1–1000 字的有效建议。"}, 400);
    }
    // Production ingress overwrites X-Real-IP; never trust the caller's forwarded chain.
    const ip = request.headers.get("x-real-ip")?.trim() ?? "";
    const client = new Request(request.url, {headers: {"x-real-ip": isIP(ip) ? ip : "unknown"}});
    const rejected = checkPublicRateLimit(client, "site-feedback-client", 6, hour)
      ?? checkPublicRateLimit(new Request(request.url), "site-feedback-global", 150, hour);
    if (rejected) return rejected;
    // An uncertain network result can be retried with the same ID without writing duplicates.
    await prisma.siteFeedback.createMany({data: [{id, message}], skipDuplicates: true});
    return authReply({ok: true}, 201);
  } catch (error) {
    if (error instanceof AuthRequestError) {
      if (error.status === 403) return authReply({error: "请从本网站提交建议。"}, 403);
      return authReply({error: "提交内容格式无效或过长。"}, error.status);
    }
    console.error("[site-feedback] Could not save a submission");
    return authReply({error: "暂时无法提交，请稍后重试。"}, 503);
  }
}

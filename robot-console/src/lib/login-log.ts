import {prisma} from "@/lib/prisma";

// 只在登录会话签发成功后调用。日志写入故障不应让用户重复登录。
export async function recordLogin(userId: string, method: "password" | "sms" | "admin_sms" | "register") {
  try {
    await prisma.loginLog.create({data: {userId, method}});
  } catch {
    console.warn("登录日志写入失败");
  }
}

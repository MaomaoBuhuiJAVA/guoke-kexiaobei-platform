import {authError, authPhone, authReply, readAuthJson, smsProof} from "@/lib/auth-request";
import {createSession} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {recordLogin} from "@/lib/login-log";
import {verifySms} from "@/lib/sms";
import {startSiteErrorTrace} from "@/lib/site-error-trace";
export async function POST(request: Request) {
  const trace=startSiteErrorTrace(request,"auth");
  let stage="request";
  try {
    const body = await readAuthJson(request);
    if (body.acceptedPolicies !== true) return authReply({error: "请先阅读并同意用户协议和隐私政策"}, 400);
    const phone = authPhone(body.phone);
    stage="sms";
    await verifySms([smsProof(body, phone, "login")]);
    stage="credentials";
    const user = await prisma.user.findUnique({where: {phone}});
    if (!user) return authReply({error: "该手机号尚未注册，请先创建账号。"}, 401);
    stage="session";
    const changed = await prisma.user.updateMany({where: {id: user.id, phone, sessionVersion: user.sessionVersion}, data: {phoneVerified: true, lastLoginAt: new Date(), lastLoginMethod: "sms"}});
    if (changed.count !== 1) return authReply({error: "账号已更新，请重新获取验证码。"}, 409);
    const session = {id: user.id, name: user.name, username: user.username, phone: user.phone, accountType: user.accountType, role: user.role, identityVerified: user.identityVerified};
    await createSession({...session, sessionVersion: user.sessionVersion});
    await recordLogin(user.id, "sms");
    return authReply({user: session});
  } catch (error) {return trace.respond(authError(error),stage,error);}
}

import {NextResponse} from "next/server";
import {getAccountDirectoryAccess} from "@/lib/auth";
import {prisma} from "@/lib/prisma";

const headers = {"Cache-Control": "private, no-store"};
const pageSize = 20;

export async function GET(request: Request) {
  try {
    const access = await getAccountDirectoryAccess();
    if (!access) return NextResponse.json({error: "请先使用园方管理员账号登录"}, {status: 401, headers});
    if (access === "forbidden") return NextResponse.json({error: "仅园方管理员可查看登录日志"}, {status: 403, headers});

    const cursor = new URL(request.url).searchParams.get("cursor");
    if (cursor !== null && (!/^[1-9]\d{0,9}$/.test(cursor) || Number(cursor) > 2147483647)) {
      return NextResponse.json({error: "分页参数无效"}, {status: 400, headers});
    }
    const rows = await prisma.loginLog.findMany({
      ...(cursor ? {cursor: {id: Number(cursor)}, skip: 1} : {}),
      orderBy: [{loggedInAt: "desc"}, {id: "desc"}],
      take: pageSize + 1,
      select: {
        id: true, loggedInAt: true, method: true,
        user: {select: {name: true, username: true, phone: true}},
      },
    });
    const logs = rows.slice(0, pageSize).map(({id, loggedInAt, method, user}) => ({
      id, loggedInAt, method, name: user.name,
      account: user.username ? `@${user.username}` : user.phone ? user.phone.replace(/^(\d{3})\d{4}(\d{4})$/, "$1****$2") : null,
    }));
    return NextResponse.json({logs, nextCursor: rows.length > pageSize ? logs[pageSize - 1].id : null}, {headers});
  } catch {
    return NextResponse.json({error: "登录日志暂时无法加载，请稍后重试"}, {status: 503, headers});
  }
}

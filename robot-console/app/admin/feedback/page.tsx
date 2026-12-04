import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {requireAdmin} from "@/lib/auth";
import {prisma} from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {title: "网站意见箱 | 科小贝", robots: {index: false, follow: false}};

const pageSize = 30;
const time = new Intl.DateTimeFormat("zh-CN", {timeZone: "Asia/Shanghai", dateStyle: "medium", timeStyle: "short"});
const pageHref = (page: number) => page === 1 ? "/admin/feedback" : `/admin/feedback?page=${page}`;

export default async function FeedbackInbox({searchParams}: {searchParams: Promise<{page?: string | string[]}>}) {
  if (!await requireAdmin()) notFound();

  const {page: value} = await searchParams;
  const page = typeof value === "string" && /^[1-9]\d{0,5}$/.test(value) ? Number(value) : 1;
  const rows = await prisma.siteFeedback.findMany({orderBy: [{createdAt: "desc"}, {id: "desc"}], skip: (page - 1) * pageSize, take: pageSize + 1});
  if (page > 1 && rows.length === 0) notFound();
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-12">
      <Link href="/lab" className="text-sm text-[#176b5d] underline">返回资源库</Link>
      <h1 className="mb-2 mt-4 text-3xl font-bold">网站意见箱</h1>
      <p className="mb-6 text-sm text-slate-600">仅园方管理员可见。建议由访客匿名提交。</p>
      {rows.length ? (
        <ol className="space-y-3" aria-label="收到的建议">
          {rows.slice(0, pageSize).map(({id, message, createdAt}) => (
            <li key={id} className="rounded-2xl border border-[#cddfd7] bg-white p-5">
              <time className="text-xs text-slate-600" dateTime={createdAt.toISOString()}>{time.format(createdAt)}</time>
              <p className="mt-2 whitespace-pre-wrap [overflow-wrap:anywhere]">{message}</p>
            </li>
          ))}
        </ol>
      ) : <p className="rounded-2xl border border-[#cddfd7] bg-white p-5">暂时还没有收到建议。</p>}
      {(page > 1 || rows.length > pageSize) && <nav className="mt-6 flex items-center gap-5 text-sm" aria-label="意见分页">
        {page > 1 && <Link className="underline" href={pageHref(page - 1)}>上一页</Link>}
        <span>第 {page} 页</span>
        {rows.length > pageSize && <Link className="underline" href={pageHref(page + 1)}>下一页</Link>}
      </nav>}
    </main>
  );
}

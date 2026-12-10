import type {Metadata} from "next";
import Link from "next/link";
import {notFound} from "next/navigation";
import {requireAdmin} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {errorActions,errorFeatures,errorIssues,errorStages} from "@/lib/site-error-report";
import {listSiteErrorGroups} from "@/lib/site-error-report-store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {title: "网站意见箱 | 科小贝", robots: {index: false, follow: false}};

const pageSize = 30;
const time = new Intl.DateTimeFormat("zh-CN", {timeZone: "Asia/Shanghai", dateStyle: "medium", timeStyle: "short"});
const pageHref = (page: number, errors: boolean) => {
  const query = new URLSearchParams();
  if (errors) query.set("view","errors");
  if (page > 1) query.set("page",String(page));
  return query.size ? `/admin/feedback?${query}` : "/admin/feedback";
};

export default async function FeedbackInbox({searchParams}: {searchParams: Promise<{page?: string | string[]; view?: string | string[]}>}) {
  if (!await requireAdmin()) notFound();

  const {page: value,view} = await searchParams;
  const errors = view === "errors";
  const page = typeof value === "string" && /^[1-9]\d{0,5}$/.test(value) ? Number(value) : 1;
  const skip = (page - 1) * pageSize;
  const [reports,suggestions] = errors
    ? [await listSiteErrorGroups(skip,pageSize+1),[]] as const
    : [[],await prisma.siteFeedback.findMany({orderBy: [{createdAt: "desc"}, {id: "desc"}], skip, take: pageSize + 1})] as const;
  const count = reports.length + suggestions.length;
  if (page > 1 && !count) notFound();
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-12">
      <Link href="/lab" className="text-sm text-[#176b5d] underline">返回资源库</Link>
      <h1 className="mb-2 mt-4 text-3xl font-bold">园所意见箱</h1>
      <p className="mb-4 text-sm text-slate-600">仅园方管理员可见。{errors ? "同类故障合并展示，保留最近 30 天。" : "建议由访客匿名提交。"}</p>
      <nav className="mb-6 flex gap-4 text-sm" aria-label="意见箱分类">
        <Link aria-current={!errors ? "page" : undefined} className={!errors ? "font-bold underline" : "underline"} href={pageHref(1,false)}>用户建议</Link>
        <Link aria-current={errors ? "page" : undefined} className={errors ? "font-bold underline" : "underline"} href={pageHref(1,true)}>故障报告</Link>
      </nav>
      {reports.length > 0 && <ol className="space-y-3" aria-label="收到的故障报告">
        {reports.slice(0,pageSize).map(report => (
          <li key={report.id} className="rounded-2xl border border-[#cddfd7] bg-white p-5">
            <h2 className="font-semibold">{errorFeatures[report.feature]?.label} · {errorIssues[report.issue]}</h2>
            <p className="mt-1 text-sm text-slate-600">{errorStages[report.stage]} · {report.count} 次 · 最近 <time dateTime={report.createdAt.toISOString()}>{time.format(report.createdAt)}</time></p>
            <dl className="mt-3 space-y-2 text-sm">
              <div><dt className="inline font-medium">最近操作：</dt><dd className="inline">{report.actions.map(action => errorActions[action]).join(" → ") || "未记录"}</dd></div>
              {report.status !== null && <div><dt className="inline font-medium">HTTP 状态：</dt><dd className="inline">{report.status}</dd></div>}
              {report.line !== null && report.column !== null && <div><dt className="inline font-medium">前端代码位置：</dt><dd className="inline">第 {report.line} 行，第 {report.column} 列</dd></div>}
              <div><dt className="inline font-medium">排查编号：</dt><dd className="inline"><code className="break-all select-all">{report.traceId}</code></dd></div>
            </dl>
          </li>
        ))}
      </ol>}
      {suggestions.length > 0 && <ol className="space-y-3" aria-label="收到的建议">
        {suggestions.slice(0, pageSize).map(({id, message, createdAt}) => (
          <li key={id} className="rounded-2xl border border-[#cddfd7] bg-white p-5">
            <time className="text-xs text-slate-600" dateTime={createdAt.toISOString()}>{time.format(createdAt)}</time>
            <p className="mt-2 whitespace-pre-wrap [overflow-wrap:anywhere]">{message}</p>
          </li>
        ))}
      </ol>}
      {!count && <p className="rounded-2xl border border-[#cddfd7] bg-white p-5">{errors ? "暂时还没有收到故障报告。" : "暂时还没有收到建议。"}</p>}
      {(page > 1 || count > pageSize) && <nav className="mt-6 flex items-center gap-5 text-sm" aria-label="意见箱分页">
        {page > 1 && <Link className="underline" href={pageHref(page - 1,errors)}>上一页</Link>}
        <span>第 {page} 页</span>
        {count > pageSize && <Link className="underline" href={pageHref(page + 1,errors)}>下一页</Link>}
      </nav>}
    </main>
  );
}

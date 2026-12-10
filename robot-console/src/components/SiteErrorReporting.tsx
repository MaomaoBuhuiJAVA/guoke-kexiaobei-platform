"use client";

import {useEffect,useSyncExternalStore} from "react";
import {browserErrorReporter,captureSiteError,errorReportKeys,getErrorReportSnapshot,getServerErrorReportSnapshot,noteErrorAction,runtimeIssue,subscribeErrorReport} from "@/lib/site-error-report-client";
import {siteRuntimeLocation} from "@/lib/site-error-report";

function noteRuntimePage() {
  const path=window.location.pathname;
  noteErrorAction("runtime",path === "/" ? "home_open" : path.startsWith("/auth/") ? "auth_open" : path === "/lab" ? "lab_open" : path.startsWith("/games") ? "game_open" : path.startsWith("/admin/") ? "admin_open" : "page_open");
}
export function SiteErrorReporting() {
  useEffect(()=>{
    const reporter=browserErrorReporter();
    const flush=()=>{void reporter.flush();};
    const onStorage=(event:StorageEvent)=>{if (event.key === null || event.key === errorReportKeys.enabled) reporter.syncPreference();};
    const onError=(event:ErrorEvent)=>{
      // Do not collect element load events, opaque cross-origin script errors or original messages.
      if (!event.error && !event.filename) return;
      if (event.filename && !event.filename.startsWith(`${location.origin}/_next/`)) return;
      noteRuntimePage();
      captureSiteError({feature:"runtime",stage:"script",issue:runtimeIssue(event.error),location:siteRuntimeLocation(event.filename,location.origin,event.lineno,event.colno)});
    };
    const onRejection=(event:PromiseRejectionEvent)=>{
      if (event.reason instanceof DOMException && event.reason.name === "AbortError") return;
      noteRuntimePage();
      captureSiteError({feature:"runtime",stage:"promise",issue:runtimeIssue(event.reason)});
    };
    window.addEventListener("error",onError);
    window.addEventListener("unhandledrejection",onRejection);
    window.addEventListener("storage",onStorage);
    window.addEventListener("online",flush);
    const timer=window.setInterval(flush,30_000);
    flush();
    return ()=>{
      window.clearInterval(timer);
      window.removeEventListener("error",onError);
      window.removeEventListener("unhandledrejection",onRejection);
      window.removeEventListener("storage",onStorage);
      window.removeEventListener("online",flush);
    };
  },[]);
  return null;
}

export function SiteRuntimeFailure({error,reset}:{error:Error;reset:()=>void}) {
  const {latest}=useSyncExternalStore(subscribeErrorReport,getErrorReportSnapshot,getServerErrorReportSnapshot);
  useEffect(()=>{noteRuntimePage();captureSiteError({feature:"runtime",stage:"render",issue:runtimeIssue(error)});},[error]);
  return <main className="mx-auto my-16 w-full max-w-xl px-5" role="alert">
    <h1 className="text-xl font-bold">页面暂时无法显示</h1>
    <p className="mt-3">可以重新加载，或通过园所意见箱报告故障。</p>
    {latest?.feature === "runtime" && latest.stage === "render" && <p className="mt-2 text-sm">排查编号：<code className="select-all break-all">{latest.traceId}</code></p>}
    <button type="button" className="mt-5 rounded-xl bg-[#176b5d] px-5 py-3 font-bold text-white" onClick={reset}>重试</button>
  </main>;
}

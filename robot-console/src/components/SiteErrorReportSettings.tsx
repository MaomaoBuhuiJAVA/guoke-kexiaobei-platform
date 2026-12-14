"use client";

import {useId,useState,useSyncExternalStore} from "react";
import {browserErrorReporter,getErrorReportSnapshot,getServerErrorReportSnapshot,subscribeErrorReport} from "@/lib/site-error-report-client";
import {errorActions,errorFeatures,errorIssues,errorStages} from "@/lib/site-error-report";
import styles from "./SiteFeedback.module.css";

const deliveryLabel = {idle:"",queued:"等待送达，将在网络恢复后尝试重传。",sending:"正在送到意见箱…",failed:"未送达，请联网后重试。",sent:"已送达园所意见箱。"};
export function SiteErrorReportSettings() {
  const {enabled,latest,delivery}=useSyncExternalStore(subscribeErrorReport,getErrorReportSnapshot,getServerErrorReportSnapshot);
  const [copied,setCopied]=useState<string>();
  const help=useId();
  return <details className={styles.diagnostics}>
    <summary>故障报告与自动发送</summary>
    <label className={styles.diagnosticsSwitch}>
      <input type="checkbox" checked={enabled} aria-describedby={help} onChange={event=>browserErrorReporter().setEnabled(event.target.checked)} />
      自动发送故障报告
    </label>
    <p id={help}>自动发送默认开启。发生故障时，故障编号、错误类型和最近几步相关操作会送到园所意见箱。报告不包含输入内容、聊天、照片或登录信息。你可随时关闭，也可预览后手动发送。</p>
    {latest ? <section className={styles.diagnosticsPreview} aria-label="最近一次故障预览">
      <p><strong>{errorFeatures[latest.feature].label} · {errorIssues[latest.issue]}</strong><br />{errorStages[latest.stage]}{latest.status ? ` · HTTP ${latest.status}` : ""}</p>
      <p>最近操作：{latest.actions.map(action=>errorActions[action]).join(" → ") || "未记录"}</p>
      {latest.location && <p>前端位置：第 {latest.location.line} 行，第 {latest.location.column} 列</p>}
      <p>排查编号：<code>{latest.traceId}</code></p>
      <div className={styles.diagnosticsActions}>
        {delivery !== "sent" && delivery !== "queued" && <button className={styles.diagnosticsButton} type="button" disabled={delivery === "sending"} onClick={()=>{void browserErrorReporter().sendLatest(latest.id);}}>{delivery === "failed" ? "重试发送" : "发送这份报告"}</button>}
        <button className={styles.diagnosticsButton} type="button" onClick={async()=>{try {await navigator.clipboard.writeText(latest.traceId);setCopied(latest.id);} catch {setCopied(undefined);}}}>{copied === latest.id ? "已复制" : "复制编号"}</button>
      </div>
      {deliveryLabel[delivery] && <p role="status">{deliveryLabel[delivery]}</p>}
    </section> : <p>当前页面还没有记录到故障。</p>}
  </details>;
}

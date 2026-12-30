"use client";

import {useEffect, useState} from "react";
import {RefreshCw} from "lucide-react";
import styles from "./AdminLoginLogs.module.css";

type Login = {id: number; loggedInAt: string; name: string; account: string | null; method: string | null};
type Page = {logs: Login[]; nextCursor: number | null};

const methodLabels: Record<string, string> = {
  password: "密码", sms: "短信验证码", admin_sms: "管理员短信验证", register: "注册后自动登录",
};
const beijingTime = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});

export function AdminLoginLogs() {
  const [cursors, setCursors] = useState<number[]>([]);
  const [page, setPage] = useState<Page | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const cursor = cursors.at(-1);
    async function load() {
      try {
        const url = "/api/admin/login-logs" + (cursor ? `?cursor=${cursor}` : "");
        const response = await fetch(url, {cache: "no-store", signal: controller.signal});
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (!response.ok) setError(data.error || "登录日志加载失败，请重试");
        else setPage(data);
      } catch {
        if (!controller.signal.aborted) setError("登录日志加载失败，请重试");
      }
    }
    void load();
    return () => controller.abort();
  }, [cursors]);

  function navigate(next: number[]) {
    setError("");
    setPage(null);
    setCursors(next);
  }

  return <section className={styles.logs}>
    <div className={styles.toolbar}>
      <span>最近成功登录 · 北京时间</span>
      <button type="button" onClick={() => navigate([])}><RefreshCw size={14} aria-hidden="true" />刷新</button>
    </div>
    {error ? <p role="alert" className={styles.message}>{error}</p> :
      !page ? <p role="status" className={styles.message}>正在加载登录日志…</p> :
      !page.logs.length ? <p className={styles.message}>暂无登录记录</p> :
      <ul className={styles.list} aria-label="登录记录">
        {page.logs.map(log => <li key={log.id}>
          <div><strong>{log.name}</strong>{log.account && <span>{log.account}</span>}</div>
          <div className={styles.when}>
            <time dateTime={log.loggedInAt}>{beijingTime.format(new Date(log.loggedInAt))}</time>
            <span>{methodLabels[log.method ?? ""] ?? "登录"}</span>
          </div>
        </li>)}
      </ul>}
    <div className={styles.pager}>
      <button type="button" disabled={!cursors.length} onClick={() => navigate(cursors.slice(0, -1))}>上一页</button>
      <span aria-live="polite">第 {cursors.length + 1} 页</span>
      <button type="button" disabled={!page?.nextCursor} onClick={() => page?.nextCursor && navigate([...cursors, page.nextCursor])}>下一页</button>
    </div>
  </section>;
}

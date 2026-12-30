"use client";

import {useCallback, useId, useRef, useState, useSyncExternalStore, type FormEvent} from "react";
import {usePathname} from "next/navigation";
import {MessageSquareText, X} from "lucide-react";
import styles from "./SiteFeedback.module.css";
import {SiteErrorReportSettings} from "./SiteErrorReportSettings";

const guideKey = "guoke.feedback.guide.v1";
const subscribe = () => () => {};
const serverGuide = () => false;
function hasPreference(area: "localStorage" | "sessionStorage") {
  try {return window[area].getItem(guideKey) === "1";} catch {return false;}
}
function remember(area: "localStorage" | "sessionStorage") {
  try {window[area].setItem(guideKey, "1");} catch {/* A blocked storage setting must not disable feedback. */}
}
const clientGuide = () => !hasPreference("localStorage") && !hasPreference("sessionStorage");

export function SiteFeedback() {
  const pathname = usePathname();
  const inGames = pathname === "/games" || pathname.startsWith("/games/");
  const shouldShowGuide = useSyncExternalStore(subscribe, clientGuide, serverGuide);
  const [closedGuide, setClosedGuide] = useState(false);
  const [never, setNever] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const launch = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const attachField = useCallback((node: HTMLTextAreaElement | null) => {
    field.current = node;
    if (node && dialog.current?.open) node.focus();
  }, []);
  const attempt = useRef<{id: string; text: string} | null>(null);
  const sending = useRef(false);
  const id = useId();

  function dismiss() {
    remember("sessionStorage");
    if (never) remember("localStorage");
    setClosedGuide(true);
  }

  function open() {
    dismiss();
    setSent(false);
    setError("");
    dialog.current?.showModal();
    field.current?.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const text = message.trim();
    if (!text) {setError("请先写下你的建议。"); field.current?.focus(); return;}
    setError("");
    setBusy(true);
    sending.current = true;
    try {
      if (attempt.current?.text !== text) attempt.current = {id: crypto.randomUUID(), text};
      const response = await fetch("/api/site-feedback", {
        method: "POST", headers: {"Content-Type": "application/json"}, credentials: "omit",
        body: JSON.stringify(attempt.current), signal: AbortSignal.timeout(12000),
      });
      if (response.status === 429) {setError("提交过于频繁，文字已保留，请稍后再试。"); return;}
      if (!response.ok || !(await response.json()).ok) throw new Error("Feedback was not confirmed");
      setMessage("");
      setSent(true);
      attempt.current = null;
    } catch {
      setError("没能确认提交结果，文字已保留，请稍后再试。");
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  return (
    <aside className={styles.dock} data-inline={pathname.startsWith("/games/play/")} aria-label="网站反馈">
      {!inGames && shouldShowGuide && !closedGuide && (
        <section className={styles.guide} aria-labelledby={`${id}-guide`}>
          <div className={styles.kicker}>园所意见箱</div>
          <h2 id={`${id}-guide`}>有什么想改进的？</h2>
          <p>点左下角的反馈图标，把使用中不方便的地方告诉我们。</p>
          <div className={styles.guideActions}>
            <label><input type="checkbox" checked={never} onChange={event => setNever(event.target.checked)} />以后不再显示</label>
            <button type="button" onClick={() => {dismiss(); launch.current?.focus();}}>知道了</button>
          </div>
          <svg className={styles.arrow} viewBox="0 0 50 32" aria-hidden="true"><path d="M43 2 Q40 19 12 24 M21 14 L11 25 L26 28" /></svg>
        </section>
      )}
      <button ref={launch} className={styles.launch} type="button" aria-label="提建议" title="提建议" aria-haspopup="dialog" onClick={open}>
        <MessageSquareText size={19} aria-hidden="true" />
      </button>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby={`${id}-title`} onClose={() => launch.current?.focus()} onCancel={event => {if (sending.current) event.preventDefault();}}>
        <button type="button" className={styles.close} aria-label="关闭反馈窗口" disabled={busy} onClick={() => dialog.current?.close()}><X size={21} aria-hidden="true" /></button>
        <div className={styles.kicker}>园所意见箱</div>
        <h2 id={`${id}-title`}>给科小贝提个建议</h2>
        {sent ? <>
          <p role="status">谢谢你！园方已收到这条建议。</p>
          <button type="button" className={styles.primary} ref={button => {button?.focus();}} onClick={() => dialog.current?.close()}>完成</button>
        </> : <form onSubmit={submit}>
          <p>哪个地方可以更好用？不用登录，也不用留下姓名。</p>
          <label className={styles.fieldLabel} htmlFor={`${id}-message`}>你的改进建议</label>
          <textarea id={`${id}-message`} ref={attachField} required maxLength={1000} rows={5} placeholder="例如：希望能按主题一次找到适合小班的科学故事。" aria-describedby={`${id}-help`} value={message} disabled={busy} onChange={event => {setMessage(event.target.value); setError("");}} />
          <div className={styles.help}><span id={`${id}-help`}>请勿填写孩子姓名、手机号等个人信息。</span><span>{message.length} / 1000</span></div>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button className={styles.primary} disabled={busy} type="submit">{busy ? "正在提交…" : "提交建议"}</button>
        </form>}
        <SiteErrorReportSettings />
      </dialog>
    </aside>
  );
}

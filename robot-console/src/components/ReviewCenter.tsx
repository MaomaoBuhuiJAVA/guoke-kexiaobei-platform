"use client";

import {ArrowLeft, ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, FlaskConical, NotebookPen, RefreshCw, ScrollText} from "lucide-react";
import Link from "next/link";
import {useEffect, useRef, useState} from "react";
import type {ReviewFilter, ReviewStatus} from "@/lib/review-types";
import type {ExperimentInput} from "@/lib/science-experiment";
import type {ScienceResourceSubmitInput} from "@/lib/science-resource-submit";
import {ScienceReviewContent} from "./ScienceReviewContent";
import styles from "./ReviewCenter.module.css";

const categories = [
  {label: "科学实验", icon: FlaskConical},
  {label: "科学诗", icon: ScrollText},
  {label: "科学故事", icon: BookOpen},
] as const;
type Category = (typeof categories)[number]["label"];
const filters = ["PENDING", "APPROVED", "REJECTED", "ALL"] as const;
const labels = {PENDING: "待审核", APPROVED: "已通过", REJECTED: "已退回", ALL: "全部"};

type Submission = {
  id: string;
  title: string;
  payload: ExperimentInput | ScienceResourceSubmitInput;
  status: ReviewStatus;
  reviewNote: string | null;
  publishedItemId: string | null;
  createdAt: string;
  updatedAt: string;
  owner: {name: string};
  reviewer: {name: string} | null;
};
type ReviewPage = {submissions: Submission[]; total: number; pageSize: number};
type LoadResult = {key: string; data: ReviewPage; error?: never} | {key: string; error: string; data?: never};
const dateFormat = new Intl.DateTimeFormat("zh-CN", {dateStyle: "medium", timeZone: "Asia/Shanghai"});
const dateTimeFormat = new Intl.DateTimeFormat("zh-CN", {dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Shanghai"});

function Badge({status}: {status: ReviewStatus}) {
  return <span className={styles.badge} data-status={status}>{labels[status]}</span>;
}

export function ReviewCenter({reviewerName}: {reviewerName: string}) {
  const [category, setCategory] = useState<Category>("科学实验");
  const [busy, setBusy] = useState(false);

  return <main className={styles.page}>
    <header className={styles.heading}>
      <div className={styles.title}><span className={styles.mark}><NotebookPen size={21} aria-hidden="true" /></span><h1>投稿审核</h1></div>
      <p>审核人：<strong>{reviewerName}</strong></p>
    </header>
    <nav className={styles.categories} aria-label="审核内容类型">
      {categories.map(({label, icon: Icon}) => <button key={label} type="button" aria-pressed={category === label} disabled={busy}
        onClick={() => setCategory(label)}><Icon size={17} aria-hidden="true" />{label}</button>)}
    </nav>
    <ReviewWorkspace key={category} category={category} busy={busy} setBusy={setBusy} />
  </main>;
}

function ReviewWorkspace({category, busy, setBusy}: {category: Category; busy: boolean; setBusy: (busy: boolean) => void}) {
  const [status, setStatus] = useState<ReviewFilter>("PENDING");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<LoadResult | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const queueHeading = useRef<HTMLHeadingElement>(null);
  const queue = useRef<HTMLUListElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);

  const api = category === "科学实验" ? "/api/science-experiments" : "/api/science-literature";
  const query = new URLSearchParams({status, page: String(page), ...(category === "科学实验" ? {review: "1"} : {category})});
  const url = `${api}?${query}`;
  const requestKey = `${url}:${revision}`;
  const data = result?.key === requestKey ? result.data : undefined;
  const loadError = result?.key === requestKey ? result.error : undefined;
  const loading = !data && !loadError;
  const selected = data?.submissions.find(item => item.id === selectedId) ?? data?.submissions[0];

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(url, {cache: "no-store", signal: controller.signal});
        const value = await response.json();
        if (!response.ok) throw new Error(value.error || "加载失败");
        if (controller.signal.aborted) return;
        const lastPage = Math.max(1, Math.ceil(value.total / value.pageSize));
        if (page > lastPage) setPage(lastPage);
        else setResult({key: requestKey, data: value});
      } catch (reason) {
        if (!controller.signal.aborted) setResult({key: requestKey, error: reason instanceof Error ? reason.message : "加载失败"});
      }
    }
    void load();
    return () => controller.abort();
  }, [page, requestKey, url]);

  function resetSelection() {
    setSelectedId(null);
    setMobileOpen(false);
  }

  function openSubmission(id: string) {
    setSelectedId(id);
    setMobileOpen(true);
    requestAnimationFrame(() => {
      if (backButton.current?.getClientRects().length) backButton.current.focus();
    });
  }

  function backToList() {
    setMobileOpen(false);
    requestAnimationFrame(() => {
      const row = queue.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');
      (row ?? queueHeading.current)?.focus();
    });
  }

  function saved(action: "approve" | "reject") {
    setNotice(action === "approve" ? "审核已通过，投稿已加入公开资源库。" : "投稿已退回，审核意见已记录。");
    resetSelection();
    setRevision(current => current + 1);
    requestAnimationFrame(() => queueHeading.current?.focus({preventScroll: true}));
  }

  const Icon = categories.find(item => item.label === category)!.icon;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 0;

  return <div className={styles.workspace}>
    <div className={styles.toolbar}>
      <nav className={styles.filters} aria-label="投稿审核状态">
        {filters.map(key => <button key={key} type="button" aria-pressed={status === key} disabled={busy}
          onClick={() => {if (status !== key) {setStatus(key); setPage(1); setNotice(""); resetSelection(); setRevision(current => current + 1);}}}>{labels[key]}</button>)}
      </nav>
      <div className={styles.tools}>
        <button type="button" className={styles.button} disabled={busy} onClick={() => {
          setNotice("");
          resetSelection();
          setRevision(current => current + 1);
        }}><RefreshCw size={15} aria-hidden="true" />刷新</button>
        <Link className={styles.button} href={`/lab?type=${encodeURIComponent(category)}`}>返回资源库<ArrowUpRight size={15} aria-hidden="true" /></Link>
      </div>
    </div>
    {notice && <p className={styles.notice} role="status">{notice}</p>}
    <div className={styles.bench} data-mobile-detail={mobileOpen && Boolean(selected)}>
      <section className={styles.queue} aria-labelledby="review-queue-heading" aria-busy={loading}>
        <header className={styles.queueHeading}>
          <h2 id="review-queue-heading" tabIndex={-1} ref={queueHeading}>投稿列表</h2>
          {data && <span>共 {data.total} 份投稿</span>}
        </header>
        <div className={styles.queueBody}>
          {loading ? <p className={styles.empty} role="status">正在加载投稿…</p> : loadError ? <p className={`${styles.empty} ${styles.error}`} role="alert">{loadError}</p>
            : data?.submissions.length ? <ul className={styles.items} ref={queue}>
              {data.submissions.map(item => <li key={item.id}>
                <button type="button" className={styles.item} aria-pressed={selected?.id === item.id} disabled={busy} onClick={() => openSubmission(item.id)}>
                  <span className={styles.itemTop}><strong>{item.title}</strong><Badge status={item.status} /></span>
                  <span className={styles.itemMeta}>{item.payload.topic} · {item.payload.ageLabel}</span>
                  <span className={styles.itemFoot}><span>{item.owner.name}</span><time dateTime={item.createdAt}>{dateFormat.format(new Date(item.createdAt))}</time></span>
                </button>
              </li>)}
            </ul> : <div className={styles.empty}><strong>暂无符合条件的投稿</strong><p>可以切换审核状态查看其他记录。</p></div>}
        </div>
        <footer className={styles.pagination} aria-label="投稿分页">
          <button type="button" className={styles.button} disabled={busy || loading || page <= 1}
            onClick={() => {resetSelection(); setPage(page - 1); setRevision(current => current + 1);}}><ChevronLeft size={15} aria-hidden="true" />上一页</button>
          <span>第 {page}{totalPages > 0 ? ` / ${totalPages}` : ""} 页</span>
          <button type="button" className={styles.button} disabled={busy || page >= totalPages}
            onClick={() => {resetSelection(); setPage(page + 1); setRevision(current => current + 1);}}>下一页<ChevronRight size={15} aria-hidden="true" /></button>
        </footer>
      </section>
      <section className={styles.detail} aria-label="投稿详情">
        {selected ? <ReviewDetail key={`${selected.id}:${selected.updatedAt}`} item={selected} api={api} category={category} icon={Icon}
          busy={busy} setBusy={setBusy} saved={saved} backButton={backButton} backToList={backToList} />
          : <div className={styles.detailEmpty}><NotebookPen size={27} aria-hidden="true" /><p>{loading ? "正在读取投稿" : "没有可查看的投稿"}</p></div>}
      </section>
    </div>
  </div>;
}

function ReviewDetail({item, api, category, icon: Icon, busy, setBusy, saved, backButton, backToList}: {
  item: Submission; api: string; category: Category; icon: (typeof categories)[number]["icon"];
  busy: boolean; setBusy: (busy: boolean) => void; saved: (action: "approve" | "reject") => void;
  backButton: React.RefObject<HTMLButtonElement | null>; backToList: () => void;
}) {
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [invalidNote, setInvalidNote] = useState(false);
  const noteField = useRef<HTMLTextAreaElement>(null);
  const saving = useRef(false);

  async function decide(action: "approve" | "reject") {
    if (item.status !== "PENDING" || saving.current) return;
    if (action === "reject" && !note.trim()) {
      setError("请填写退回原因");
      setInvalidNote(true);
      noteField.current?.focus();
      return;
    }
    const kind = category === "科学实验" ? "实验" : "投稿";
    if (!window.confirm(action === "approve" ? `确认审核通过并公开这份${kind}？` : `确认退回这份${kind}？`)) return;
    saving.current = true;
    setBusy(true);
    setError("");
    setInvalidNote(false);
    try {
      const response = await fetch(`${api}/${encodeURIComponent(item.id)}/review`, {
        method: "PATCH", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({action, reviewNote: note, expectedUpdatedAt: item.updatedAt}),
      });
      const value = await response.json();
      if (!response.ok) throw new Error(value.error || "审核失败");
      saved(action);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "审核失败");
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return <>
    <header className={styles.detailHeading}>
      <button type="button" className={`${styles.button} ${styles.back}`} disabled={busy} ref={backButton} onClick={backToList}><ArrowLeft size={16} aria-hidden="true" />返回投稿列表</button>
      <div className={styles.detailType}><Icon size={16} aria-hidden="true" />{category}<Badge status={item.status} /></div>
      <h2>{item.title}</h2>
      <dl className={styles.metadata}>
        <div><dt>主题</dt><dd>{item.payload.topic}</dd></div>
        <div><dt>年龄段</dt><dd>{item.payload.ageLabel}</dd></div>
        <div><dt>投稿人</dt><dd>{item.owner.name}</dd></div>
        {item.payload.author && <div><dt>作者 / 提供者</dt><dd>{item.payload.author}</dd></div>}
        <div><dt>提交时间</dt><dd><time dateTime={item.createdAt}>{dateTimeFormat.format(new Date(item.createdAt))}</time></dd></div>
      </dl>
    </header>
    <div className={styles.reading} tabIndex={0} role="region" aria-label="投稿内容">
      <ScienceReviewContent payload={item.payload} />
      {item.status !== "PENDING" && <section className={styles.record}>
        <h3>审核记录 · {labels[item.status]}</h3>
        <p>审核人：{item.reviewer?.name || "未记录"}</p>
        <p className={styles.text}>{item.reviewNote || "未填写审核意见"}</p>
        {item.publishedItemId && <Link href={`/lab?item=${encodeURIComponent(item.publishedItemId)}`}>查看已发布资源<ArrowUpRight size={15} aria-hidden="true" /></Link>}
      </section>}
    </div>
    {item.status === "PENDING" && <footer className={styles.decision}>
      <label htmlFor="review-note">审核意见 <span id="review-note-hint">退回时必填</span></label>
      <textarea id="review-note" ref={noteField} value={note} disabled={busy} maxLength={2000} rows={2} placeholder="填写修改建议或审核说明"
        aria-invalid={invalidNote || undefined} aria-describedby={invalidNote ? "review-note-hint review-error" : "review-note-hint"}
        onChange={event => {setNote(event.target.value); if (invalidNote) {setInvalidNote(false); setError("");}}} />
      <div className={styles.actions}>
        {error ? <p id="review-error" className={styles.error} role="alert">{error}</p> : <p>通过后公开展示</p>}
        <div>
          <button type="button" className={`${styles.button} ${styles.reject}`} disabled={busy} onClick={() => void decide("reject")}>退回修改</button>
          <button type="button" className={`${styles.button} ${styles.primary}`} disabled={busy} onClick={() => void decide("approve")}>{busy ? "保存中…" : "通过并公开"}</button>
        </div>
      </div>
    </footer>}
  </>;
}

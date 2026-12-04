"use client";

import { useEffect, useRef, useState } from "react";
import { FileText, Trash2, X } from "lucide-react";
import { deleteScienceDraft, listScienceDrafts, readScienceDraft, type ScienceDraft, type ScienceDraftSummary } from "@/lib/science-drafts";
import styles from "./ScienceDraftBox.module.css";

const timeFormat = new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeStyle: "short" });

export function ScienceDraftBox({ accountId, onClose, onResume }: {
  accountId: string;
  onClose: () => void;
  onResume: (draft: ScienceDraft) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [drafts, setDrafts] = useState<ScienceDraftSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    let active = true;
    void listScienceDrafts(accountId).then(
      (results) => { if (active) setDrafts(results); },
      () => { if (active) setError("无法读取本机草稿，请检查浏览器存储设置。"); },
    ).finally(() => { if (active) setLoading(false); });
    return () => {
      active = false;
      element?.close();
      document.body.style.overflow = overflow;
    };
  }, [accountId]);

  async function resume(id: string) {
    setBusy(true);
    setError("");
    try {
      const draft = await readScienceDraft(accountId, id);
      if (draft) onResume(draft);
      else {
        setDrafts((current) => current.filter((item) => item.id !== id));
        setError("这份草稿已不存在。");
      }
    } catch {
      setError("草稿无法打开，请稍后再试。");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setBusy(true);
    setError("");
    try {
      await deleteScienceDraft(accountId, id);
      setDrafts((current) => current.filter((item) => item.id !== id));
      setConfirmId(null);
    } catch {
      setError("未能删除草稿，请重试。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="science-draft-box-title" onCancel={(event) => {
      event.preventDefault();
      if (!busy) onClose();
    }}>
      <header className={styles.header}>
        <h2 id="science-draft-box-title">草稿箱</h2>
        <button type="button" aria-label="关闭草稿箱" onClick={onClose} disabled={busy}><X size={21} /></button>
      </header>
      <p className={styles.hint}>科学诗、科学故事和科学实验的草稿只保存在当前浏览器。用同一账号登录即可继续编辑。</p>
      {loading && <p className={styles.empty} role="status">正在读取草稿…</p>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {!loading && !error && drafts.length === 0 && <p className={styles.empty}>还没有草稿</p>}
      <ul className={styles.list}>
        {drafts.map((draft) => (
          <li key={draft.id} className={styles.item}>
            <div className={styles.summary}>
              <FileText size={19} aria-hidden="true" />
              <div><strong>{draft.title || `未命名${draft.category}`}</strong><small>{draft.category} · {timeFormat.format(draft.updatedAt)}</small></div>
            </div>
            <div className={styles.actions}>
              {confirmId === draft.id ? <>
                <span>删除后不可恢复</span>
                <button type="button" disabled={busy} onClick={() => setConfirmId(null)}>取消</button>
                <button type="button" className={styles.danger} disabled={busy} onClick={() => void remove(draft.id)}>确认删除</button>
              </> : <>
                <button type="button" className={styles.primary} disabled={busy} onClick={() => void resume(draft.id)}>继续编辑</button>
                <button type="button" disabled={busy} onClick={() => setConfirmId(draft.id)}><Trash2 size={14} aria-hidden="true" /> 删除</button>
              </>}
            </div>
          </li>
        ))}
      </ul>
    </dialog>
  );
}

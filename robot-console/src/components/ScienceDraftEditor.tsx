import { useCallback, useRef, useState } from "react";
import { deleteScienceDraft, hasScienceDraftContent, saveScienceDraft, updateScienceDraftAttachments, type ScienceDraft } from "@/lib/science-drafts";

type DraftStatus = "empty" | "saving" | "saved" | "error";

export function useScienceDraft(initialDraft: ScienceDraft, restored: boolean) {
  const [draft, setDraft] = useState(initialDraft);
  const [status, setStatus] = useState<DraftStatus>(restored ? "saved" : "empty");
  const current = useRef(initialDraft);
  const pending = useRef<Promise<void>>(Promise.resolve());

  function persist(next: ScienceDraft) {
    const hasContent = hasScienceDraftContent(next);
    setStatus("saving");
    // Start each transaction on input rather than waiting for a debounce or an unload event.
    const write = hasContent ? saveScienceDraft(next) : deleteScienceDraft(next.accountId, next.id);
    pending.current = write;
    void write.then(
      () => { if (pending.current === write) setStatus(hasContent ? "saved" : "empty"); },
      () => { if (pending.current === write) setStatus("error"); },
    );
    return write;
  }

  function update(change: (previous: ScienceDraft) => ScienceDraft) {
    const next = updateScienceDraftAttachments(current.current, change(current.current));
    current.current = next;
    setDraft(next);
    persist(next);
  }

  const waitForSave = useCallback(() => pending.current.catch(() => undefined), []);

  async function clearAfterSubmission(): Promise<boolean> {
    await waitForSave();
    try {
      await deleteScienceDraft(current.current.accountId, current.current.id);
      return true;
    } catch {
      return false;
    }
  }

  return { draft, status, update, waitForSave, clearAfterSubmission, retry: () => persist(current.current) };
}

export function ScienceDraftStatus({ status, onRetry, disabled }: { status: DraftStatus; onRetry: () => void; disabled: boolean }) {
  return (
    <div className="science-draft-status">
      <span role="status">{{
        empty: "填写后会自动保存为本机草稿。",
        saving: "正在保存草稿…",
        saved: "草稿已保存到本机。",
        error: "草稿未能保存，请检查浏览器存储或剩余空间。关闭前请备份未保存的内容。",
      }[status]}</span>
      {status === "error" && <button type="button" onClick={onRetry} disabled={disabled}>重试保存</button>}
    </div>
  );
}

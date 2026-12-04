"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { LoaderCircle, Upload, X } from "lucide-react";
import type { ExperimentInput } from "@/lib/science-experiment";
import { EXPERIMENT_FIELDS } from "@/lib/experiment-fields";
import type { ScienceDraft, ScienceDraftField, ScienceDraftFileField } from "@/lib/science-drafts";
import { uploadLabel, type UploadProgress } from "@/lib/science-upload-policy";
import { uploadScienceMaterial } from "@/lib/science-upload-client";
import { ScienceDraftStatus, useScienceDraft } from "./ScienceDraftEditor";
import styles from "./ExperimentSubmit.module.css";

const attachments = [
  ["coverFile", "封面图片（可选）", "image/png,image/jpeg,image/webp"],
  ["videoFile", "实验视频（可选）", "video/mp4,video/webm,video/quicktime"],
  ["supportingFile", "教案 / 原稿（可选）", ".pdf,.doc,.docx,.txt,.ppt,.pptx"],
] as const;

export function ExperimentSubmitDialog({ initialDraft, restored, onClose, onSubmitted }: {
  initialDraft: ScienceDraft;
  restored: boolean;
  onClose: () => void;
  onSubmitted: (title: string, cleared: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closing = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<UploadProgress>(null);
  const { draft, status, update, waitForSave, clearAfterSubmission, retry } = useScienceDraft(initialDraft, restored);
  const { fields, files, stepImages: images } = draft;

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      element?.close();
      document.body.style.overflow = previous;
    };
  }, []);

  function close() {
    if (busy || closing.current) return;
    closing.current = true;
    void waitForSave().then(onClose);
  }

  function changeField(field: ScienceDraftField, value: string) {
    if (!closing.current) update((current) => ({ ...current, fields: { ...current.fields, [field]: value } }));
  }

  function changeFile(field: ScienceDraftFileField, file: File | null) {
    if (!closing.current) update((current) => ({ ...current, files: { ...current.files, [field]: file } }));
  }

  function changeImages(change: (images: ScienceDraft["stepImages"]) => ScienceDraft["stepImages"]) {
    if (!closing.current) update((current) => ({ ...current, stepImages: change(current.stepImages) }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || closing.current) return;
    if (images.length > 12) {
      setError("步骤图片最多12张");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const upload = (file: File | null, folder: "covers" | "supporting" | "stories") =>
        file?.size ? uploadScienceMaterial(file, folder, setProgress) : "";
      const input: ExperimentInput = {
        title: fields.title, ageLabel: fields.ageLabel, topic: fields.topic, author: fields.author, description: fields.description,
        objectives: fields.objectives, materials: fields.materials, steps: fields.steps, principle: fields.principle, safety: fields.safety,
        coverUrl: await upload(files.coverFile, "covers"),
        videoUrl: await upload(files.videoFile, "stories"),
        documentUrl: await upload(files.supportingFile, "supporting"),
        documentName: files.supportingFile?.name ?? "",
        stepImages: [],
      };
      for (const image of images) {
        input.stepImages.push({ url: await uploadScienceMaterial(image.file, "supporting", setProgress), caption: image.caption });
      }
      setProgress(null);
      const response = await fetch("/api/science-experiments", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "提交失败，请重试");
      if (data?.submission?.status !== "PENDING") throw new Error("未能确认投稿状态，请稍后重试");
      const cleared = await clearAfterSubmission();
      onSubmitted(input.title, cleared);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "提交失败，请重试");
    } finally {
      setProgress(null);
      setBusy(false);
    }
  }

  return createPortal(
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="experiment-upload-title" onCancel={(event) => { event.preventDefault(); close(); }}>
      <header className={styles.header}>
        <div><small>新增园本资料 · 科学实验</small><h2 id="experiment-upload-title">上传科学实验</h2></div>
        <button type="button" aria-label="关闭实验上传" disabled={busy} onClick={close}><X size={22} /></button>
      </header>
      <form onSubmit={submit}>
        <p className={styles.hint}>按实验卡片结构填写。提交后进入审核，教师或管理员审核通过后才会公开展示。</p>
        <ScienceDraftStatus status={status} onRetry={() => void retry()} disabled={busy} />
        <fieldset disabled={busy} className={styles.fields}>
          <div className={styles.grid}>
            <label>实验标题 *<input name="title" value={fields.title} onChange={(event) => changeField("title", event.target.value)} required maxLength={160} placeholder="例如：纸桥承重" /></label>
            <label>适用年龄段 *<select name="ageLabel" value={fields.ageLabel} onChange={(event) => changeField("ageLabel", event.target.value)} required><option value="" disabled>请选择</option>{["托班", "小班", "中班", "大班"].map((age) => <option key={age}>{age}</option>)}</select></label>
            <label>科学主题 *<input name="topic" value={fields.topic} onChange={(event) => changeField("topic", event.target.value)} required maxLength={160} placeholder="例如：结构与力" /></label>
            <label>作者 / 提供者 *<input name="author" value={fields.author} onChange={(event) => changeField("author", event.target.value)} required maxLength={160} placeholder="教师或教研组" /></label>
          </div>
          <label>内容简介<textarea name="description" value={fields.description} onChange={(event) => changeField("description", event.target.value)} maxLength={20000} rows={2} placeholder="简要说明实验的观察重点" /></label>
          {EXPERIMENT_FIELDS.map(([key, label]) => <label key={key}>{label} *<textarea name={key} value={fields[key]} onChange={(event) => changeField(key, event.target.value)} required maxLength={20000} rows={key === "steps" ? 5 : 3} placeholder={key === "steps" ? "按顺序逐行填写操作步骤及观察现象" : `填写${label}`} /></label>)}
          <div className={styles.grid}>
            {attachments.map(([field, label, accept]) => <div key={field} className="science-draft-experiment-file">
              <label>{label}<input type="file" accept={accept} onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) changeFile(field, file);
                event.target.value = "";
              }} /></label>
              {files[field] && <div className="science-draft-file-summary"><small>{files[field].name}</small><button type="button" onClick={() => changeFile(field, null)}>移除附件</button></div>}
            </div>)}
            <label>步骤图片（可多选）<input type="file" multiple accept="image/png,image/jpeg,image/webp" onChange={(event) => {
              const selected = Array.from(event.target.files ?? []);
              if (selected.length) changeImages(() => selected.map((file) => ({ file, caption: "" })));
              event.target.value = "";
            }} /></label>
          </div>
          <p className={styles.hint}>每份附件不超过100MB。步骤图按下方顺序展示，可调整顺序并补充说明。</p>
          {images.map((image, index) => <div className={styles.step} key={index}>
            <span>步骤图 {index + 1} · {image.file.name}</span>
            <input aria-label={`步骤图${index + 1}说明`} value={image.caption} maxLength={200} placeholder="这一步的说明" onChange={(event) => changeImages((current) => current.map((item, i) => i === index ? { ...item, caption: event.target.value } : item))} />
            <div>
              <button type="button" disabled={index === 0} onClick={() => changeImages((current) => {
                const next = [...current];
                [next[index - 1], next[index]] = [next[index], next[index - 1]];
                return next;
              })}>上移</button>
              <button type="button" onClick={() => changeImages((current) => current.filter((_, i) => i !== index))}>移除</button>
            </div>
          </div>)}
        </fieldset>
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <footer className={styles.footer}>
          <button type="button" disabled={busy} onClick={close}>关闭</button>
          <button type="submit" disabled={busy} className={styles.primary}>{busy ? <LoaderCircle size={16} /> : <Upload size={16} />} {busy ? uploadLabel(progress) : "提交审核"}</button>
        </footer>
      </form>
    </dialog>, document.body,
  );
}

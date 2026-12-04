/* Reviewer-only media can use authenticated same-origin routes. */
/* eslint-disable @next/next/no-img-element */
import {ArrowUpRight, FileText} from "lucide-react";
import type {ExperimentInput} from "@/lib/science-experiment";
import type {ScienceResourceSubmitInput} from "@/lib/science-resource-submit";
import {ScienceReviewVideo} from "./ScienceReviewVideo";
import styles from "./ReviewCenter.module.css";

function TextBlock({title, text, poem = false}: {title: string; text: string; poem?: boolean}) {
  return text?.trim() ? <section className={styles.contentBlock}>
    <h3>{title}</h3><p className={poem ? styles.poem : styles.text}>{text}</p>
  </section> : null;
}

function Media({coverUrl, videoUrl}: {coverUrl: string; videoUrl: string}) {
  if (!coverUrl && !videoUrl) return null;
  return <div className={styles.media}>
    {coverUrl && <section className={styles.contentBlock}>
      <h3>封面</h3>
      <a href={coverUrl} target="_blank" rel="noopener noreferrer" aria-label="打开原始封面图片"><img src={coverUrl} alt="投稿封面" loading="lazy" /></a>
    </section>}
    {videoUrl && <section className={styles.contentBlock}>
      <h3>视频</h3>
      <ScienceReviewVideo key={videoUrl} src={videoUrl} label="投稿视频" />
      <a className={styles.mediaLink} href={videoUrl} target="_blank" rel="noopener noreferrer">打开视频<ArrowUpRight size={14} aria-hidden="true" /></a>
    </section>}
  </div>;
}

type Attachment = {label: string; url?: string; name?: string};
function Attachments({files}: {files: Attachment[]}) {
  const uploaded = files.filter(file => file.url || file.name);
  if (!uploaded.length) return null;
  return <section className={styles.contentBlock}>
    <h3>投稿附件</h3>
    <ul className={styles.attachments}>{uploaded.map(({label, url, name}) => {
      const caption = <><FileText size={17} aria-hidden="true" /><span>{label}{name ? `：${name}` : ""}</span></>;
      return <li key={label}>{url ? <a href={url} target="_blank" rel="noopener noreferrer">{caption}<ArrowUpRight size={15} aria-hidden="true" /></a>
        : <span className={styles.fileLabel}>{caption}</span>}</li>;
    })}</ul>
  </section>;
}

export function ScienceReviewContent({payload}: {payload: ExperimentInput | ScienceResourceSubmitInput}) {
  if ("steps" in payload) {
    return <div className={styles.content}>
      <TextBlock title="实验简介" text={payload.description} />
      <TextBlock title="实验目标" text={payload.objectives} />
      <div className={styles.procedure}>
        <TextBlock title="材料准备" text={payload.materials} />
        <TextBlock title="实验步骤" text={payload.steps} />
      </div>
      <TextBlock title="科学原理" text={payload.principle} />
      <TextBlock title="实验补充说明" text={payload.safety} />
      {payload.stepImages?.length > 0 && <section className={styles.contentBlock}>
        <h3>步骤图</h3>
        <div className={styles.figures}>{payload.stepImages.map((image, index) => <figure key={`${index}:${image.url}`}>
          <a href={image.url} target="_blank" rel="noopener noreferrer" aria-label={`打开步骤图 ${index + 1} 原图`}>
            <img src={image.url} alt={`步骤图 ${index + 1}`} loading="lazy" />
          </a>
          <figcaption><strong>步骤图 {index + 1}</strong>{image.caption && <p className={styles.text}>{image.caption}</p>}</figcaption>
        </figure>)}</div>
      </section>}
      <Media coverUrl={payload.coverUrl} videoUrl={payload.videoUrl} />
      <Attachments files={[{label: "教案 / 原稿", url: payload.documentUrl, name: payload.documentName}]} />
    </div>;
  }

  const isPoem = payload.category === "科学诗";
  // The usual story form saves its teaching notes as both fields; imports may supply separate text.
  // A validator-generated excerpt (first 500 characters) is not a second submission field.
  const separateExcerpt = Boolean(payload.excerpt && payload.excerpt !== payload.body && payload.excerpt !== payload.body?.slice(0, 500));
  return <div className={styles.content}>
    {separateExcerpt && <TextBlock title={isPoem ? "简介" : "故事简介"} text={payload.excerpt} />}
    <TextBlock title={isPoem ? "科学诗正文" : separateExcerpt ? "故事正文" : "内容简介 / 教学提示"} text={payload.body} poem={isPoem} />
    <Media coverUrl={payload.coverUrl} videoUrl={payload.videoUrl} />
    <Attachments files={[
      {label: "原稿", url: payload.documentUrl, name: payload.documentName},
      {label: "补充材料", url: payload.supportingUrl, name: payload.supportingName},
    ]} />
    {payload.sourceFile && payload.sourceFile !== payload.documentName && <TextBlock title="来源" text={payload.sourceFile} />}
  </div>;
}

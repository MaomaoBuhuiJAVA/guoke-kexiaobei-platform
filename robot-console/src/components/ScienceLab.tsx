"use client";

import Image from "next/image";
import {canManageScience} from "@/lib/science-access";
import {ExperimentSubmitDialog} from "./ExperimentSubmitDialog";
import { ScienceDraftBox } from "./ScienceDraftBox";
import { ScienceDraftStatus, useScienceDraft } from "./ScienceDraftEditor";
import { createScienceDraft, type ScienceDraft, type ScienceDraftFileField } from "@/lib/science-drafts";
import {ScienceSocialProvider,ResourceSocialBar,RecordScienceView,useScienceSocial} from "./ScienceSocial";
import {ResourceHeaderBrand} from "./ResourceHeaderBrand";
import {sortSciencePopularity} from "@/lib/science-social";
import Link from "next/link";
import {uploadLabel, type UploadProgress} from "@/lib/science-upload-policy";
import {playbackFailure} from "@/lib/science-media-diagnostics-client";
import {captureSiteError,noteErrorAction,requestErrorTraceId,responseErrorTrace,withErrorTrace} from "@/lib/site-error-report-client";
import {errorTraceHeader,type ErrorIssue} from "@/lib/site-error-report";
import { uploadScienceMaterial, uploadScienceVideoWithCover } from "@/lib/science-upload-client";
import { AnimatePresence, motion } from "motion/react";
import {
  BookOpen,
  CheckCircle2,
  CircleAlert,
  Clapperboard,
  ExternalLink,
  FileText,
  FlaskConical,
  Gamepad2,
  MapPin,
  House,
  Inbox,
  Image as ImageIcon,
  LoaderCircle,
  Plus,
  PlayCircle,
  RotateCcw,
  Search,
  Upload,
  X,
} from "lucide-react";
import { AccountMenu } from "@/components/AccountMenu";
import type { SessionUser } from "@/lib/auth";
import Markdown from "react-markdown";
import {
  useCallback,
  useDeferredValue,
  useEffect,
  type FormEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { GooeyNav, type GooeyNavItem } from "@/components/GooeyNav";
import { MobileAppNav, type MobileAppNavItem } from "@/components/MobileAppNav";
import { SciencePet } from "@/components/SciencePet";
import type { AiChatCoverSync } from "@/lib/ai-chat-stream";
import { isPlayableMediaUrl } from "@/lib/media-url";
import {
  SCIENCE_CATEGORIES,
  SCIENCE_LITERATURE_AGE_GROUPS,
  type ScienceKnowledgeItem,
  type ScienceKnowledgeSummary,
} from "@/lib/science-types";
import {
  availableAges,
  availableTypes,
  filterScienceItems,
  normalizeScienceSelection,
  type ScienceSelection,
} from "@/lib/science-navigation";
import {
  experimentImageCaption,
  experimentImageRole,
  orderedExperimentImages,
} from "@/lib/science-step-images";

const labNavItems: GooeyNavItem[] = [
  { key: "overview", label: "科小贝首页", href: "/" },
  { key: "lab", label: "科小贝资源库", href: "/lab" },
  { key: "games", label: "科学乐园", href: "/games" },
  { key: "garden", label: "游园活动", href: "/garden" },
];

const labMobileNavItems: MobileAppNavItem[] = [
  { key: "科学诗", label: "科学诗", href: "#lab-results", icon: BookOpen },
  { key: "科学故事", label: "科学故事", href: "#lab-results", icon: Clapperboard },
  { key: "科学实验", label: "科学实验", href: "#lab-results", icon: FlaskConical },
];

const labHeroPhotos = [
  "/gallery/campus-04.webp",
  "/gallery/campus-05.webp",
  "/gallery/campus-06.webp",
  "/gallery/campus-03.webp",
  "/gallery/campus-07.webp",
];


function ResourceIcon({ type }: { type: string }) {
  if (type === "图片资源") return <ImageIcon size={14} />;
  if (type === "视频资源") return <PlayCircle size={14} />;
  return <FileText size={14} />;
}

const categoryVisuals = {
  科学诗: {
    icon: BookOpen,
    image: "/lab-category-buttons/poetry.png",
  },
  科学故事: {
    icon: Clapperboard,
    image: "/lab-category-buttons/story.png",
  },
  科学实验: {
    icon: FlaskConical,
    image: "/lab-category-buttons/experiment.png",
  },
} as const;

function CompactFilterRow({
  label,
  items,
  value,
  onChange,
  counts,
}: {
  label: string;
  items: readonly string[];
  value: string;
  onChange: (value: string) => void;
  counts?: ReadonlyMap<string, number>;
}) {
  const rowClassName =
    label === "类型"
      ? "compact-filter-row compact-filter-row--type"
      : "compact-filter-row";

  return (
    <div className={rowClassName}>
      <span className="compact-filter-row__label">{label}</span>
      <div className="compact-filter-row__choices" role="radiogroup" aria-label={`选择${label}`}>
        {items.map((item) => {
          const isAllChoice = item === "全部";
          const categoryVisual =
            label === "类型" ? categoryVisuals[item as keyof typeof categoryVisuals] : null;
          const Icon = categoryVisual?.icon;
          const count = counts?.get(item);
          const isActive = isAllChoice ? !value : value === item;

          return (
            <button
              key={item}
              type="button"
              className={`compact-filter-choice${isActive ? " is-active" : ""}${label === "年龄段" ? " is-age" : ""}${categoryVisual ? " is-type" : ""}${isAllChoice ? " is-all" : ""}`}
              role="radio"
              aria-checked={isActive}
              aria-label={categoryVisual ? item : undefined}
              onClick={() => onChange(item)}
              title={categoryVisual ? item : undefined}
            >
              {categoryVisual ? (
                <Image
                  className="compact-filter-choice__illustration"
                  src={categoryVisual.image}
                  alt=""
                  width={56}
                  height={56}
                  sizes="56px"
                  aria-hidden="true"
                />
              ) : null}
              {Icon ? <Icon size={18} strokeWidth={2.25} aria-hidden="true" /> : null}
              <span className={categoryVisual ? "compact-filter-choice__label" : undefined}>{item}</span>
              {typeof count === "number" ? <small>{count}</small> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function publicImages(item: ScienceKnowledgeSummary) {
  return orderedExperimentImages(item.resources);
}

function literatureTone(item: ScienceKnowledgeSummary) {
  const source = `${item.id}:${item.topic ?? ""}`;
  const score = Array.from(source).reduce((total, character) => total + character.charCodeAt(0), 0);
  return `tone-${score % 4}`;
}

function scienceStoryCoverPath(item: ScienceKnowledgeSummary) {
  return item.category === "科学故事"
    ? item.coverUrl || `/science-story-covers/${item.id}.webp`
    : "";
}

function sciencePoemCoverPath(item: ScienceKnowledgeSummary) {
  return item.category === "科学诗"
    ? item.coverUrl || `/science-poem-covers/${item.id}.webp`
    : "";
}

function dynamicLiteratureCover(item: ScienceKnowledgeSummary) {
  return item.coverUrl || "";
}

function isDirectVideoUrl(value: string) {
  return isPlayableMediaUrl(value);
}

function isWechatVideoRedirect(value: string) {
  try {
    return new URL(value).hostname.toLowerCase().endsWith("qr105.cn");
  } catch {
    return false;
  }
}

function InlineVideoPlayer({ source, poster, label }: { source: string; poster?: string; label: string }) {
  const [failed, setFailed] = useState("");
  const [attempt, setAttempt] = useState(0);

  if (failed) {
    return (
      <div className="video-resource__error" role="alert">
        <CircleAlert size={22} aria-hidden="true" />
        <span>{failed}</span>
        <button
          type="button"
          onClick={() => {
            setFailed("");
            setAttempt((current) => current + 1);
          }}
        >
          <RotateCcw size={16} aria-hidden="true" />
          重新加载
        </button>
      </div>
    );
  }

  return (
    <video
      key={attempt}
      className="video-resource__player"
      controls
      playsInline
      preload="metadata"
      poster={poster || undefined}
      aria-label={label}
      src={source}
      onLoadStart={() => noteErrorAction("video","video_open")}
      onPlay={() => noteErrorAction("video","video_play")}
      onLoadedData={({currentTarget}) => {
        if (!currentTarget.videoWidth || !currentTarget.videoHeight) setFailed(playbackFailure(true));
      }}
      onError={({currentTarget}) => setFailed(playbackFailure(false, currentTarget.error?.code))}
    >
      您的浏览器不支持视频播放，请使用下方链接打开。
    </video>
  );
}

function StoryVideoCover({ source, fallback, onError }: { source: string; fallback: string; onError: () => void }) {
  const [frame, setFrame] = useState("");
  useEffect(() => {
    let disposed = false;
    const video = document.createElement("video");
    video.crossOrigin = "anonymous";
    video.muted = true;
    video.preload = "metadata";
    video.src = source;
    const capture = () => {
      if (!video.videoWidth || !video.videoHeight) return;
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      try {
        canvas.getContext("2d")?.drawImage(video, 0, 0);
        const dataUrl = canvas.toDataURL("image/webp", 0.86);
        if (!disposed) setFrame(dataUrl);
      } catch {
        if (!disposed) onError();
      }
    };
    video.addEventListener("loadeddata", capture, { once: true });
    video.addEventListener("error", onError, { once: true });
    video.load();
    return () => {
      disposed = true;
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [onError, source]);
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={frame || fallback} alt="" className="knowledge-card__literature-art" aria-hidden="true" />;
}

function KnowledgeCard({
  item,
  onOpen,
}: {
  item: ScienceKnowledgeSummary;
  onOpen: () => void;
}) {
  const cardImages=publicImages(item);
  const thumbnail = cardImages.find(image=>/封面|cover/iu.test(image.title))??cardImages[0];
  const isLiterature = item.category === "科学诗" || item.category === "科学故事";
  const isStory = item.category === "科学故事";
  const isPoem = item.category === "科学诗";
  // Keep the failed source URL instead of a boolean. A newly generated cover
  // has a different URL, so it can render immediately without an extra effect.
  const [failedStoryCover, setFailedStoryCover] = useState("");
  const [failedPoemCover, setFailedPoemCover] = useState("");
  const categoryVisual =
    categoryVisuals[item.category as keyof typeof categoryVisuals] ?? categoryVisuals.科学实验;
  const CategoryIcon = categoryVisual.icon;
  const mediaVariant = item.category === "科学诗" ? "poetry" : item.category === "科学故事" ? "story" : "experiment";
  const storyCover = scienceStoryCoverPath(item);
  const poemCover = sciencePoemCoverPath(item);
  const storyVideoUrl = item.videoUrl ?? "";
  const storyCoverFailed = Boolean(storyCover && failedStoryCover === storyCover);
  const poemCoverFailed = Boolean(poemCover && failedPoemCover === poemCover);
  const [useStoryVideoCover, setUseStoryVideoCover] = useState(false);
  const dynamicCover = dynamicLiteratureCover(item);
  const literatureImage = isStory && storyCover
    ? storyCoverFailed ? categoryVisual.image : storyCover
    : isPoem && poemCover
      ? poemCoverFailed ? categoryVisual.image : poemCover
      : categoryVisual.image;
  const handleStoryCoverError = useCallback(() => setFailedStoryCover(storyCover), [storyCover]);
  const handleStoryImageError = useCallback(() => {
    if (!storyCoverFailed && !item.coverUrl && isDirectVideoUrl(storyVideoUrl)) {
      setUseStoryVideoCover(true);
      return;
    }
    setFailedStoryCover(storyCover);
  }, [item.coverUrl, storyCover, storyCoverFailed, storyVideoUrl]);
  return (
    <div className="knowledge-card-shell">
    <button
      type="button"
      className={`knowledge-card${isLiterature ? ` knowledge-card--literature knowledge-card--${literatureTone(item)}` : ""}`}
      onClick={onOpen}
      aria-label={`打开${item.category}：${item.title}`}
    >
      <span
        className={`knowledge-card__media knowledge-card__media--${mediaVariant}${thumbnail && !isLiterature ? "" : " is-placeholder"}`}
      >
        {isLiterature ? (
          <>
            {isStory && useStoryVideoCover && !storyCoverFailed && isDirectVideoUrl(storyVideoUrl) ? (
              <StoryVideoCover
                source={storyVideoUrl}
                fallback={categoryVisual.image}
                onError={() => {
                  setUseStoryVideoCover(false);
                  handleStoryCoverError();
                }}
              />
            ) : dynamicCover ? (
              // Generated cover URLs can be served by OSS or Dify at runtime.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={literatureImage}
                alt=""
                className="knowledge-card__literature-art"
                onError={isStory ? handleStoryImageError : isPoem ? () => setFailedPoemCover(poemCover) : undefined}
                aria-hidden="true"
              />
            ) : (
              <Image
                src={literatureImage}
                alt=""
                fill
                unoptimized
                sizes="(min-width: 720px) 30vw, 46vw"
                className="knowledge-card__literature-art"
                onError={isStory ? handleStoryImageError : isPoem ? () => setFailedPoemCover(poemCover) : undefined}
                aria-hidden="true"
              />
            )}
            <span className="knowledge-card__literature-shade" aria-hidden="true" />
            <span className="knowledge-card__literature-icon" aria-hidden="true">
              <CategoryIcon size={19} strokeWidth={2} />
            </span>
            <strong className="knowledge-card__cover-title">{item.title}</strong>
          </>
        ) : thumbnail ? (
          <Image
            src={thumbnail.publicPath}
            alt={thumbnail.title}
            fill
            sizes="(min-width: 1024px) 360px, (min-width: 720px) 50vw, 38vw"
          />
        ) : (
          <span className="knowledge-card__placeholder" aria-hidden="true">
            <Image
              src={categoryVisual.image}
              alt=""
              fill
              sizes="(min-width: 1024px) 360px, 38vw"
              className="knowledge-card__placeholder-image"
            />
            <span className="knowledge-card__placeholder-shade" />
            <span className="knowledge-card__placeholder-content">
              <CategoryIcon size={30} strokeWidth={1.9} />
              <small>{item.category}</small>
            </span>
          </span>
        )}
        {item.category !== "科学实验" ? (
          <span className="knowledge-card__semester">{item.ageLabel}</span>
        ) : null}
      </span>
      <span className={`knowledge-card__body${isLiterature ? " knowledge-card__body--literature" : ""}`}>
        <span className="knowledge-card__category-row">
          {item.category === "科学实验" && item.ageLabel ? (
            <span className="knowledge-card__experiment-age">{item.ageLabel}</span>
          ) : null}
          <span className="knowledge-card__category">{item.category}</span>
        </span>
        <strong className="knowledge-card__body-title">{item.title}</strong>
        <span className="knowledge-card__excerpt">{item.excerpt}</span>
        <span className="knowledge-card__footer">
          <span className="knowledge-card__resource-list">
            {item.resourceTypes.slice(0, 3).map((type) => (
              <span key={type} title={type}>
                <ResourceIcon type={type} />
              </span>
            ))}
          </span>
        </span>
      </span>
    </button>
    <ResourceSocialBar itemId={item.id} title={item.title} compact/>
    </div>
  );
}

function KnowledgeDetail({
  summary,
  item,
  loading,
  onClose,
}: {
  summary: ScienceKnowledgeSummary;
  item: ScienceKnowledgeItem | null;
  loading: boolean;
  onClose: () => void;
}) {
  const display = item ?? summary;
  const images = publicImages(display);
  const userSubmittedLiterature =
    (display.category === "科学诗" || display.category === "科学故事") &&
    item?.allocationBasis === "用户提交";
  const submittedPoem = display.category === "科学诗" && userSubmittedLiterature;
  const detailBody = item?.body || display.excerpt;
  // Story covers are the first frame of the video. They belong on the
  // catalogue card and as the video's poster, so showing them again as a
  // gallery item creates a duplicate block in the detail dialog. User-
  // submitted poem covers follow the same rule, while built-in poem artwork
  // remains available as the poem's detail image.
  const detailImages = display.category === "科学故事" || userSubmittedLiterature
    ? images.filter((image) => !/(?:封面|cover)/iu.test(image.title))
    : images;
  const imageGroups = [
    {
      key: "material",
      label: "材料准备",
      images: images.filter((image) => experimentImageRole(image) === "material" && !/封面|cover/iu.test(image.title)),
    },
    {
      key: "operation",
      label: "操作步骤",
      images: images.filter((image) => experimentImageRole(image) !== "material" && !/封面|cover/iu.test(image.title)),
    },
  ].filter((group) => group.images.length);
  const videoResources = display.resources.filter(
    (resource) => resource.type === "视频资源" && resource.isPublic,
  );
  const videoPoster =
    display.coverUrl ||
    images.find((image) => /(?:封面|cover)/iu.test(image.title))?.publicPath ||
    (display.category === "科学故事" ? scienceStoryCoverPath(display) : "");

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  return (
    <motion.div
      className="detail-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <button
        type="button"
        className="detail-overlay__backdrop"
        onClick={onClose}
        aria-label="关闭资料"
      />
      <motion.article
        className="knowledge-detail"
        role="dialog"
        aria-modal="true"
        aria-labelledby="knowledge-detail-title"
        initial={{ y: 28, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 20, opacity: 0 }}
        transition={{ type: "spring", damping: 28, stiffness: 280 }}
      >
        <header className="knowledge-detail__header">
          <div>
            <span>
              {display.category} · {display.topic} · {display.ageLabel}
            </span>
            <h2 id="knowledge-detail-title">{display.title}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} title="关闭">
            <X size={21} />
          </button>
        </header>

        <div className="knowledge-detail__scroll">
          <div className="knowledge-detail__meta">
            {display.author ? <span>作者/提供者：{display.author}</span> : null}
            {item?.sourceFile ? (
              <span>
                来源：{item.sourceFile}
                {item.sourcePage ? ` · 第 ${item.sourcePage} 页` : ""}
              </span>
            ) : null}
          </div>

          {detailImages.length && display.category !== "科学实验" ? (
            <div className="knowledge-detail__gallery">
              {detailImages.map((image) => (
                <figure key={image.id}>
                  <span className="knowledge-detail__image">
                    <Image
                      src={image.publicPath}
                      alt={image.title}
                      fill
                      unoptimized={/^https?:\/\//iu.test(image.publicPath)}
                      sizes="(min-width: 720px) 410px, 90vw"
                    />
                  </span>
                  <figcaption>{image.title}</figcaption>
                </figure>
              ))}
            </div>
          ) : null}

          {videoResources.length ? (
            <section className="video-resource" aria-label="实验视频资源">
              <div className="video-resource__items">
                {videoResources.map((videoResource, index) => {
                  const videoLabel = `视频资源 ${index + 1}`;
                  const videoUrl =
                    videoResource.externalUrl || (index === 0 ? item?.videoUrl : "");
                  const isPlayableVideo = Boolean(videoUrl && isDirectVideoUrl(videoUrl));
                  const qrContent = videoResource.publicPath ? (
                    <>
                      <Image
                        src={videoResource.publicPath}
                        alt={`${videoLabel}二维码`}
                        width={144}
                        height={144}
                        sizes="144px"
                      />
                      <span>{videoUrl ? "扫码观看视频" : "扫码查看视频"}</span>
                    </>
                  ) : null;

                  return (
                    <div className="video-resource__item" key={videoResource.id}>
                      {videoResources.length > 1 ? (
                        <span className="video-resource__label">{videoLabel}</span>
                      ) : null}
                      {isPlayableVideo ? (
                        <InlineVideoPlayer
                          source={videoUrl ?? ""}
                          poster={videoPoster || undefined}
                          label={`播放${display.title}的${videoLabel}`}
                        />
                      ) : null}
                      <div className="video-resource__actions">
                        {videoUrl ? (
                          <a className="video-link" href={videoUrl} target="_blank" rel="noreferrer">
                            <PlayCircle size={19} />
                            {isPlayableVideo ? "播放视频" : isWechatVideoRedirect(videoUrl) ? "在微信中打开" : "打开视频页面"}
                            <ExternalLink size={15} />
                          </a>
                        ) : null}
                        {qrContent ? (
                          videoUrl ? (
                            <a
                              className="video-qr-code"
                              href={videoUrl}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`扫码打开${videoLabel}`}
                            >
                              {qrContent}
                            </a>
                          ) : (
                            <span className="video-qr-code" aria-label={`${videoLabel}二维码`}>
                              {qrContent}
                            </span>
                          )
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : display.resources.some((resource) => resource.type === "视频资源") ? (
            <div className="video-source-note" role="note">
              <PlayCircle size={18} />
              <div>
                <strong>暂未提供在线播放链接</strong>
                <span>视频原文件已收录，公开播放地址补充后可在此直接观看。</span>
              </div>
            </div>
          ) : null}

          {loading ? (
            <div className="detail-loading">
              <LoaderCircle className="spin" size={20} />
              正在读取资料正文
            </div>
          ) : (
            <>
              <div className={`markdown-content knowledge-detail__content${submittedPoem ? " knowledge-detail__content--verse" : ""}`}>
                {submittedPoem ? detailBody : <Markdown>{detailBody}</Markdown>}
              </div>
              {item&&<RecordScienceView itemId={item.id}/>}
              <ResourceSocialBar itemId={display.id} title={display.title} alwaysComments/>
              {display.resources.some(resource=>resource.isPublic&&(resource.type==="教案资源"||resource.type==="文档资源"))&&<section className="knowledge-detail__documents" aria-label="实验教案与附件"><h3>教案与附件</h3>{display.resources.filter(resource=>resource.isPublic&&(resource.type==="教案资源"||resource.type==="文档资源")).map(resource=><a className="video-link" key={resource.id} href={resource.externalUrl||resource.publicPath} target="_blank" rel="noopener noreferrer"><FileText size={18}/>{resource.title}<ExternalLink size={15}/></a>)}</section>}

              {display.category === "科学实验" && images.length ? (
                <section className="knowledge-detail__steps" aria-labelledby="experiment-step-images">
                  <h3 id="experiment-step-images">实验图片</h3>
                  {imageGroups.map((group) => (
                    <section className="knowledge-detail__step-group" key={group.key}>
                      <h4>{group.label}</h4>
                      <ol className="knowledge-detail__gallery">
                        {group.images.map((image) => {
                          const caption = experimentImageCaption(image);
                          return (
                            <li key={image.id}>
                              <figure>
                                <span className="knowledge-detail__image knowledge-detail__step-image">
                                  <Image
                                    src={image.publicPath}
                                    alt={`${group.label}：${caption}`}
                                    fill
                                    sizes="(min-width: 720px) 410px, 90vw"
                                  />
                                </span>
                                <figcaption>{caption}</figcaption>
                              </figure>
                            </li>
                          );
                        })}
                      </ol>
                    </section>
                  ))}
                </section>
              ) : null}
            </>
          )}
        </div>
      </motion.article>
    </motion.div>
  );
}

type MaterialCategory = "科学诗" | "科学故事";

type MaterialSubmitPayload = ScienceDraft["files"] & {
  category: MaterialCategory;
  form: ScienceDraft["fields"];
  onUploadProgress: (percentage: UploadProgress) => void;
  clearDraft: () => Promise<boolean>;
};

type MaterialSuccessNotice = {
  title: string;
  description: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function textValue(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function firstText(record: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = textValue(record[key]);
    if (value) return value;
  }
  return "";
}

/**
 * The story video is still local at this point, so its first decodable frame
 * can be safely rendered to a canvas and saved as the card cover.  A failed
 * extraction must not prevent the video itself from being submitted.
 */
async function extractVideoFirstFrame(file: File): Promise<File | null> {
  if (typeof document === "undefined" || typeof URL === "undefined") return null;

  let objectUrl: string;
  try {
    objectUrl = URL.createObjectURL(file);
  } catch {
    return null;
  }

  return new Promise((resolve) => {
    const video = document.createElement("video");
    let finished = false;
    let targetTime = 0;

    const cleanup = () => {
      window.clearTimeout(timeoutId);
      video.removeEventListener("loadedmetadata", handleMetadata);
      video.removeEventListener("loadeddata", handleLoadedData);
      video.removeEventListener("seeked", captureFrame);
      video.removeEventListener("error", handleError);
      video.pause();
      video.removeAttribute("src");
      try {
        video.load();
      } catch {
        // The element is never attached to the page, so releasing the URL is enough.
      }
      URL.revokeObjectURL(objectUrl);
    };

    const finish = (cover: File | null) => {
      if (finished) return;
      finished = true;
      cleanup();
      resolve(cover);
    };

    const captureFrame = () => {
      if (!video.videoWidth || !video.videoHeight) {
        finish(null);
        return;
      }

      try {
        const maxWidth = 1280;
        const scale = Math.min(1, maxWidth / video.videoWidth);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
        canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
        const context = canvas.getContext("2d");
        if (!context) {
          finish(null);
          return;
        }

        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (!blob) {
            finish(null);
            return;
          }
          const fileStem = file.name.replace(/\.[^.]+$/, "").trim() || "story";
          finish(new File([blob], `${fileStem}-cover.webp`, { type: "image/webp" }));
        }, "image/webp", 0.86);
      } catch {
        finish(null);
      }
    };

    const handleMetadata = () => {
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      targetTime = duration > 0 ? Math.min(0.1, Math.max(0, duration - 0.001)) : 0;
      if (targetTime > 0) {
        try {
          video.currentTime = targetTime;
        } catch {
          captureFrame();
        }
      } else if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        captureFrame();
      }
    };

    const handleLoadedData = () => {
      if (targetTime <= 0) captureFrame();
    };

    const handleError = () => finish(null);

    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.addEventListener("loadedmetadata", handleMetadata);
    video.addEventListener("loadeddata", handleLoadedData);
    video.addEventListener("seeked", captureFrame);
    video.addEventListener("error", handleError);
    const timeoutId = window.setTimeout(() => finish(null), 12_000);
    video.src = objectUrl;
    video.load();
  });
}

async function uploadMaterialFile(
  file: File,
  folder: Parameters<typeof uploadScienceMaterial>[1],
  onProgress: (percentage: UploadProgress) => void,
) {
  return uploadScienceMaterial(file, folder, onProgress);
}

function ScienceMaterialDialog({
  error,
  initialDraft,
  restored,
  submitting,
  onClose,
  onSubmit,
}: {
  error: string;
  initialDraft: ScienceDraft;
  restored: boolean;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: MaterialSubmitPayload) => Promise<void>;
}) {
  const { draft, status, update, waitForSave, clearAfterSubmission, retry } = useScienceDraft(initialDraft, restored);
  const category = draft.category as MaterialCategory;
  const form = draft.fields;
  const { coverFile, poemFile, videoFile, supportingFile } = draft.files;
  const [videoMissing, setVideoMissing] = useState(false);
  const [recognizing, setRecognizing] = useState(false);
  const [recognitionNotice, setRecognitionNotice] = useState("");
  const [uploadProgress, setUploadProgress] = useState<UploadProgress>(null);
  const recognition = useRef<AbortController | null>(null);
  const closing = useRef(false);

  const close = useCallback(() => {
    if (submitting || closing.current) return;
    closing.current = true;
    recognition.current?.abort();
    void waitForSave().then(onClose);
  }, [submitting, waitForSave, onClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      recognition.current?.abort();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [close]);

  async function recognizePoemFile(file: File) {
    const controller = new AbortController();
    recognition.current = controller;
    setRecognizing(true);
    setRecognitionNotice("正在识别文件内容…");
    const requestBody = new FormData();
    requestBody.set("file", file);
    requestBody.set("category", "科学诗");

    try {
      const response = await fetch("/api/science-resources/recognize", {
        method: "POST",
        body: requestBody,
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("recognition failed");
      const payload = (await response.json()) as unknown;
      const root = isRecord(payload) ? payload : {};
      const candidate = [root.fields, root.data, root.result, root.item, root].find(isRecord);
      if (!candidate) throw new Error("empty recognition result");

      if (controller.signal.aborted) return;
      update((draft) => {
        const current = draft.fields;
        return {
          ...draft,
          fields: {
            ...current,
            title: firstText(candidate, ["title", "name", "poemTitle"]) || current.title,
            ageLabel: firstText(candidate, ["ageLabel", "age", "ageGroup"]) || current.ageLabel,
            topic: firstText(candidate, ["topic", "theme", "subject"]) || current.topic,
            author: firstText(candidate, ["author", "provider", "creator"]) || current.author,
            poemText: firstText(candidate, ["poemText", "content", "body", "text"]) || current.poemText,
            description: firstText(candidate, ["description", "excerpt", "summary"]) || current.description,
          },
        };
      });
      setRecognitionNotice("已识别并填入表单，请检查后提交");
    } catch {
      if (!controller.signal.aborted) setRecognitionNotice("暂时无法自动识别，请继续手动填写");
    } finally {
      if (!controller.signal.aborted) setRecognizing(false);
    }
  }

  function updateField(field: keyof typeof form, value: string) {
    if (!closing.current) update((current) => ({ ...current, fields: { ...current.fields, [field]: value } }));
  }

  function updateFile(field: ScienceDraftFileField, file: File | null) {
    if (closing.current) return;
    update((current) => ({ ...current, files: { ...current.files, [field]: file } }));
    if (field === "videoFile") setVideoMissing(false);
    if (field === "poemFile") {
      recognition.current?.abort();
      setRecognizing(false);
      setRecognitionNotice("");
      if (file) void recognizePoemFile(file);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || recognizing || closing.current) return;
    if (category === "科学故事" && !videoFile) {
      setVideoMissing(true);
      return;
    }
    void onSubmit({ category, form, ...draft.files, onUploadProgress: setUploadProgress, clearDraft: clearAfterSubmission });
  }

  const isPoem = category === "科学诗";

  return (
    <motion.div
      className="detail-overlay science-material-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <button
        type="button"
        className="detail-overlay__backdrop"
        onClick={close}
        aria-label="关闭新增材料"
      />
      <motion.article
        className="science-material-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="science-material-dialog-title"
        initial={{ y: 28, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 20, opacity: 0 }}
        transition={{ type: "spring", damping: 28, stiffness: 280 }}
      >
        <header className="knowledge-detail__header science-material-dialog__header">
          <div>
            <span>新增园本资料 · {category}</span>
            <h2 id="science-material-dialog-title">添加新材料</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={close}
            title="关闭"
            disabled={submitting}
          >
            <X size={21} />
          </button>
        </header>

        <form className="science-material-dialog__form" onSubmit={handleSubmit}>
          <p className="science-material-dialog__hint">
            带 <b>*</b> 的信息为必填项。材料审核通过后公开。{isPoem ? "未上传封面时优先使用视频首帧；没有视频或取帧失败时，审核通过后自动生成卡通封面。" : "未上传封面时，优先使用视频首帧。"}
          </p>

          <ScienceDraftStatus status={status} onRetry={() => void retry()} disabled={submitting} />
          <fieldset className="science-draft-fields" disabled={submitting}>
            <div className="science-material-dialog__fields">
              <label>
                <span>标题 <b>*</b></span>
                <input
                  required
                  value={form.title}
                  onChange={(event) => updateField("title", event.target.value)}
                  placeholder={isPoem ? "例如：会发光的萤火虫" : "例如：小水滴的旅行"}
                />
              </label>
              <label>
                <span>适用年龄段 <b>*</b></span>
                <select
                  required
                  value={form.ageLabel}
                  onChange={(event) => updateField("ageLabel", event.target.value)}
                >
                  <option value="">请选择年龄段</option>
                  {SCIENCE_LITERATURE_AGE_GROUPS.map((age) => <option key={age} value={age}>{age}</option>)}
                </select>
              </label>
              <label>
                <span>科学主题 <b>*</b></span>
                <input
                  required
                  value={form.topic}
                  onChange={(event) => updateField("topic", event.target.value)}
                  placeholder="例如：生命科学、光与影"
                />
              </label>
              <label>
                <span>作者 / 提供者 <b>*</b></span>
                <input
                  required
                  value={form.author}
                  onChange={(event) => updateField("author", event.target.value)}
                  placeholder="填写姓名或班级"
                />
              </label>
            </div>

            {isPoem ? (
              <label className="science-material-dialog__wide-field">
                <span>科学诗正文 <b>*</b></span>
                <textarea
                  required
                  value={form.poemText}
                  onChange={(event) => updateField("poemText", event.target.value)}
                  placeholder="输入科学诗正文，也可以先上传文件让 AI 帮你填充"
                  rows={7}
                />
              </label>
            ) : (
              <label className="science-material-dialog__wide-field">
                <span>内容简介 / 教学提示 <b>*</b></span>
                <textarea
                  required
                  value={form.description}
                  onChange={(event) => updateField("description", event.target.value)}
                  placeholder="简要说明故事内容、科学发现或引导重点"
                  rows={5}
                />
              </label>
            )}

            <div className="science-material-dialog__uploads">
              {isPoem ? (
                <div className="science-material-dialog__upload-field">
                  <span>诗歌文件 / 图片（可选）</span>
                  <label className="science-material-dialog__file-picker">
                    <Upload size={17} />
                    <span>{poemFile ? poemFile.name : "上传后 AI 识别并填充"}</span>
                    <input
                      type="file"
                      accept=".txt,.doc,.docx,.pdf,image/*"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) updateFile("poemFile", file);
                        event.target.value = "";
                      }}
                    />
                  </label>
                  {poemFile && <button type="button" className="science-draft-remove-file" onClick={() => updateFile("poemFile", null)}>移除附件</button>}
                  {recognizing || recognitionNotice ? (
                    <small className={recognizing ? "is-loading" : ""}>
                      {recognizing ? <LoaderCircle size={13} className="spin" /> : null}
                      {recognitionNotice}
                    </small>
                  ) : null}
                </div>
              ) : null}
              <div className="science-material-dialog__upload-field">
                <span>{isPoem ? "科学诗视频（可选）" : <>故事视频 <b>*</b></>}</span>
                <label className="science-material-dialog__file-picker">
                  <Upload size={17} />
                  <span>{videoFile ? videoFile.name : "上传视频文件"}</span>
                  <input
                    aria-label={isPoem ? "上传科学诗视频（可选）" : "上传故事视频"}
                    aria-required={!isPoem}
                    aria-invalid={videoMissing || undefined}
                    type="file"
                    accept="video/*,.mp4,.webm,.mov"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) updateFile("videoFile", file);
                      event.target.value = "";
                    }}
                  />
                </label>
                  {videoFile && <button type="button" className="science-draft-remove-file" onClick={() => updateFile("videoFile", null)}>移除附件</button>}
                {videoMissing && <small role="alert">请选择故事视频。</small>}
                <small>每段最多 100 MB。上传后会检查画面，必要时转成兼容的 MP4。</small>
              </div>
              <div className="science-material-dialog__upload-field">
                <span>封面图片（可选）</span>
                <label className="science-material-dialog__file-picker">
                  <Upload size={17} />
                  <span>{coverFile ? coverFile.name : isPoem ? "不上传则优先使用视频首帧" : "不上传则使用视频首帧"}</span>
                  <input
                    type="file"
                    accept="image/*,.jpg,.jpeg,.png,.webp"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) updateFile("coverFile", file);
                      event.target.value = "";
                    }}
                  />
                </label>
                  {coverFile && <button type="button" className="science-draft-remove-file" onClick={() => updateFile("coverFile", null)}>移除附件</button>}
              </div>
              <div className="science-material-dialog__upload-field">
                <span>补充材料（可选）</span>
                <label className="science-material-dialog__file-picker">
                  <Upload size={17} />
                  <span>{supportingFile ? supportingFile.name : "上传图片或文档"}</span>
                  <input
                    type="file"
                    accept="image/*,.txt,.doc,.docx,.pdf,.ppt,.pptx"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) updateFile("supportingFile", file);
                      event.target.value = "";
                    }}
                  />
                </label>
                  {supportingFile && <button type="button" className="science-draft-remove-file" onClick={() => updateFile("supportingFile", null)}>移除附件</button>}
              </div>
            </div>

          </fieldset>
          {error && <p role="alert">{error}</p>}
          <footer className="science-material-dialog__actions">
            <button type="button" className="science-material-dialog__cancel" onClick={close} disabled={submitting}>
              关闭
            </button>
            <button type="submit" className="science-material-dialog__submit" disabled={submitting || recognizing}>
              {submitting ? <LoaderCircle size={17} className="spin" /> : <Plus size={17} />}
              {submitting
                ? uploadLabel(uploadProgress)
                : "提交新材料"}
            </button>
          </footer>
        </form>
      </motion.article>
    </motion.div>
  );
}

function ScienceLabContent({
  initialItems,
  initialResourceId,
  initialCategory,
  initialUser,
}: {
  initialItems: ScienceKnowledgeSummary[];
  initialResourceId?: string;
  initialCategory?: string;
  initialUser?: SessionUser | null;
}) {
  const mobileNavItems: MobileAppNavItem[] = [
    ...labMobileNavItems,
    ...(initialUser ? [{ key: "games", label: "科学乐园", href: "/games", icon: Gamepad2 }] : []),
    { key: "garden", label: "游园活动", href: "/garden", icon: MapPin },
  ];
  const [items, setItems] = useState<ScienceKnowledgeSummary[]>(initialItems);
  const [selection, setSelection] = useState<ScienceSelection>(() =>
    normalizeScienceSelection(initialItems, {
      category: initialCategory ?? "",
      topic: "",
      ageLabel: "",
    }),
  );
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(12);
  const [selectedSummary, setSelectedSummary] = useState<ScienceKnowledgeSummary | null>(null);
  const [selectedItem, setSelectedItem] = useState<ScienceKnowledgeItem | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [resourceNotice, setResourceNotice] = useState("");
  const [materialSuccessNotice, setMaterialSuccessNotice] = useState<MaterialSuccessNotice | null>(null);
  const [upload, setUpload] = useState<{ draft: ScienceDraft; restored: boolean } | null>(null);
  const [draftBoxOpen, setDraftBoxOpen] = useState(false);
  const editorId = initialUser && canManageScience(initialUser) ? initialUser.id : null;
  const uploadCategory = SCIENCE_CATEGORIES.find((category) => category === selection.category);
  const activeUpload = upload && upload.draft.accountId === editorId ? upload : null;
  const [materialSubmitting, setMaterialSubmitting] = useState(false);
  const [heroIndex, setHeroIndex] = useState(0);
  const autoOpenedResourceId = useRef<string | null>(null);
  const deferredQuery = useDeferredValue(query);
  const {order:popularityOrder}=useScienceSocial();

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setHeroIndex((current) => (current + 1) % labHeroPhotos.length);
    }, 4600);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!materialSuccessNotice) return;
    const timer = window.setTimeout(() => setMaterialSuccessNotice(null), 5200);
    return () => window.clearTimeout(timer);
  }, [materialSuccessNotice]);

  useEffect(() => {
    function applySyncedCover(event: Event) {
      const sync = (event as CustomEvent<AiChatCoverSync>).detail;
      if (!sync?.itemId || !sync.coverUrl) return;

      setItems((current) => current.map((item) => (
        item.id === sync.itemId ? { ...item, coverUrl: sync.coverUrl } : item
      )));
      setSelectedSummary((current) => (
        current?.id === sync.itemId ? { ...current, coverUrl: sync.coverUrl } : current
      ));
      setSelectedItem((current) => {
        if (current?.id !== sync.itemId) return current;
        const existingCover = current.resources.find(
          (resource) => resource.type === "图片资源" && /(?:封面|cover)/iu.test(resource.title),
        );
        const resources = existingCover
          ? current.resources.map((resource) => resource.id === existingCover.id
            ? { ...resource, publicPath: sync.coverUrl, externalUrl: sync.coverUrl }
            : resource)
          : [
            ...current.resources,
            {
              id: `synced-cover-${sync.itemId}`,
              type: "图片资源" as const,
              knowledgeBaseId: current.baseId,
              semester: current.semester,
              title: `${current.title} · 封面`,
              filePath: current.sourceFile,
              publicPath: sync.coverUrl,
              externalUrl: sync.coverUrl,
              source: "科小贝智能体生成封面",
              isPublic: true,
            },
          ];
        return { ...current, coverUrl: sync.coverUrl, resources };
      });
      setMaterialSuccessNotice({
        title: "封面已同步",
        description: `《${sync.title}》的新卡通封面已更新到资料库`,
      });
    }

    window.addEventListener("kexiaobei:cover-synced", applySyncedCover);
    return () => window.removeEventListener("kexiaobei:cover-synced", applySyncedCover);
  }, []);

  const categories = useMemo(() => availableTypes(items), [items]);
  const ages = useMemo(
    () => availableAges(initialItems, selection.category, ""),
    [initialItems, selection.category],
  );
  const ageCounts = useMemo(
    () =>
      new Map(
        ages.map((age) => [
          age,
          items.filter(
            (item) =>
              (!selection.category || item.category === selection.category) &&
              item.ageLabel === age,
          ).length,
        ]),
      ),
    [ages, items, selection.category],
  );

  const filtered = useMemo(
    () => sortSciencePopularity(filterScienceItems(items, { ...selection, query: deferredQuery }),popularityOrder,"views"),
    [deferredQuery, items, selection,popularityOrder],
  );

  function changeCategory(category: string) {
    const nextCategory = category === "全部" ? "" : category;
    setSelection(
      normalizeScienceSelection(items, {
        category: nextCategory,
        topic: "",
        ageLabel: "",
      }),
    );
    setVisibleCount(12);
    const nextUrl = nextCategory
      ? `/lab?type=${encodeURIComponent(nextCategory)}`
      : "/lab";
    window.history.replaceState(null, "", nextUrl);
    document.getElementById("lab-results")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start",
    });
  }

  function changeAge(ageLabel: string) {
    setSelection({ ...selection, ageLabel: ageLabel === "全部" ? "" : ageLabel });
    setVisibleCount(12);
  }

  const closeDetail = useCallback(() => {
    setSelectedSummary(null);
    setSelectedItem(null);
    setDetailLoading(false);
  }, []);

  const openDetail = useCallback(async (summary: ScienceKnowledgeSummary) => {
    setResourceNotice("");
    setSelectedSummary(summary);
    setSelectedItem(null);
    setDetailLoading(true);

    try {
      const response = await fetch(
        `/api/science-resources?item=${encodeURIComponent(summary.id)}`,
      );
      if (!response.ok) throw new Error("Knowledge detail request failed");
      const payload = (await response.json()) as { item?: ScienceKnowledgeItem };
      setSelectedItem(payload.item ?? null);
    } catch {
      setSelectedItem(null);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const submitMaterial = useCallback(async ({
    category,
    form,
    coverFile,
    poemFile,
    videoFile,
    supportingFile,
    onUploadProgress,
    clearDraft,
  }: MaterialSubmitPayload) => {
    setMaterialSubmitting(true);
    setResourceNotice("");
    setMaterialSuccessNotice(null);
    onUploadProgress(null);
    noteErrorAction("upload","upload_start");
    const requestBody = new FormData();
    requestBody.set("category", category);
    requestBody.set("title", form.title.trim());
    requestBody.set("ageLabel", form.ageLabel.trim());
    requestBody.set("topic", form.topic.trim());
    requestBody.set("author", form.author.trim());
    requestBody.set("description", form.description.trim());
    requestBody.set("poemText", form.poemText.trim());
    try {
      if (coverFile) {
        const coverUrl = await uploadMaterialFile(coverFile, "covers", onUploadProgress);
        requestBody.set("coverUrl", coverUrl);
      }
      if (videoFile && category === "科学诗" && !coverFile) {
        const video = await uploadScienceVideoWithCover(videoFile, onUploadProgress);
        requestBody.set("videoUrl", video.url);
        if (video.coverUrl) requestBody.set("coverUrl", video.coverUrl);
      } else if (videoFile) {
        const [videoUrl, storyCover] = await Promise.all([
          uploadMaterialFile(videoFile, category === "科学故事" ? "stories" : "videos", onUploadProgress),
          category === "科学故事" && !coverFile ? extractVideoFirstFrame(videoFile) : Promise.resolve(null),
        ]);
        requestBody.set("videoUrl", videoUrl);

        if (storyCover) {
          try {
            const coverUrl = await uploadMaterialFile(storyCover, "covers", onUploadProgress);
            requestBody.set("coverUrl", coverUrl);
          } catch {
            // A video without a usable browser thumbnail can still be shared.
          }
        }
      }
      if (poemFile) {
        requestBody.set("documentUrl", await uploadMaterialFile(poemFile, "poems", onUploadProgress));
        requestBody.set("documentName", poemFile.name);
      }
      if (supportingFile) {
        requestBody.set("supportingUrl", await uploadMaterialFile(supportingFile, "supporting", onUploadProgress));
        requestBody.set("supportingName", supportingFile.name);
      }
      onUploadProgress(null);
      noteErrorAction("upload","upload_save");
      const requestId = requestErrorTraceId();
      const saveError = (message: string, issue: ErrorIssue, response?: Response) => {
        const trace = response && responseErrorTrace(response,"upload","save");
        const traceId = captureSiteError({feature:"upload",stage:trace?.stage ?? "save",issue,traceId:trace?.traceId ?? requestId,
          ...(response && !response.ok ? {status:response.status} : {})});
        return new Error(withErrorTrace(message,traceId));
      };
      let response: Response;
      try {
        response = await fetch("/api/science-resources", {
          method: "POST",
          body: requestBody,
          ...(requestId ? {headers:{[errorTraceHeader]:requestId}} : {}),
        });
      } catch {
        throw saveError("网络连接中断，未能确认投稿状态，请稍后重试。","network");
      }
      const payload = (await response.json().catch(() => null)) as unknown;
      if (!response.ok) {
        const message = isRecord(payload) ? firstText(payload, ["error", "message"]) : "";
        const fallback = message || "材料暂时无法保存，请稍后重试";
        if (response.status === 408 || response.status === 504) throw saveError(fallback,"timeout",response);
        if (response.status >= 500) throw saveError(fallback,"server",response);
        throw new Error(fallback);
      }

      if (!isRecord(payload) || !isRecord(payload.submission) || payload.submission.status !== "PENDING") {
        throw saveError("未能确认投稿状态，请稍后重试","invalid",response);
      }
      const cleared = await clearDraft();
      setUpload(null);
      if (!cleared) setResourceNotice("材料已提交审核，但本机草稿未能清理，可到草稿箱手动删除。");
      setMaterialSuccessNotice({
        title: "已提交审核",
        description: `《${form.title.trim()}》审核通过后会在资源库公开。`,
      });
    } catch (error) {
      onUploadProgress(null);
      setResourceNotice(error instanceof Error ? error.message : "材料暂时无法保存，请稍后重试");
    } finally {
      setMaterialSubmitting(false);
    }
  }, []);

  useEffect(() => {
    if (!initialResourceId || autoOpenedResourceId.current === initialResourceId) return;

    const summary = initialItems.find((item) => item.id === initialResourceId) ??
      items.find((item) => item.id === initialResourceId);
    if (!summary) {
      autoOpenedResourceId.current = initialResourceId;
      const noticeTimer = window.setTimeout(() => {
        setResourceNotice("未找到对应资料，可能已更新或下架。请在下方搜索资源名称。");
      }, 0);
      return () => window.clearTimeout(noticeTimer);
    }

    const autoOpenTimer = window.setTimeout(() => {
      autoOpenedResourceId.current = initialResourceId;
      void openDetail(summary);
    }, 0);

    return () => window.clearTimeout(autoOpenTimer);
  }, [initialItems, initialResourceId, items, openDetail]);

  return (
    <div className="lab-page">
      <header className="lab-site-header">
        <div className="lab-site-header__inner">
          <ResourceHeaderBrand/>
          <GooeyNav items={labNavItems} activeKey="lab" />
          <AccountMenu initialUser={initialUser} />
        </div>
      </header>

      <MobileAppNav
        items={mobileNavItems}
        activeKey={selection.category}
        onSelect={(item) => {
          if (item.href.startsWith("#")) changeCategory(item.key);
        }}
      />

      <main>
        <section className="lab-hero">
          <div className="lab-hero__photos" aria-hidden="true">
            {labHeroPhotos.map((photo, index) => (
              <Image
                alt=""
                className={index === heroIndex ? "is-active" : ""}
                fill
                key={photo}
                priority={index === 0}
                sizes="100vw"
                src={photo}
              />
            ))}
            <div className="lab-hero__shade" />
          </div>
          <div className="lab-shell lab-hero__inner">
            <div className="lab-hero__copy">
              <p className="lab-eyebrow">国科二幼园本资源中心</p>
              <h1>
                科小贝
                <span className="rotating-text">资源库</span>
              </h1>
              <p>汇集园本科学诗、教师实验与家庭实验资料。</p>
              <div className="lab-hero__progress" aria-hidden="true">
                {labHeroPhotos.map((photo, index) => (
                  <span className={index === heroIndex ? "is-active" : ""} key={photo} />
                ))}
              </div>
            </div>
            <div className="lab-search">
              <Link className="lab-search__home" href="/" aria-label="返回首页" title="返回首页">
                <House size={18} aria-hidden="true" />
              </Link>
              <Search size={20} aria-hidden="true" />
              <input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setVisibleCount(12);
                }}
                placeholder="搜索实验、科学诗或作者"
                aria-label="搜索知识库"
              />
              {query ? (
                <button type="button" onClick={() => {
                  setQuery("");
                  setVisibleCount(12);
                }} title="清空搜索">
                  <X size={17} />
                </button>
              ) : null}
            </div>
          </div>
        </section>

        <section className="lab-shell lab-content" id="lab-results">
          <div className="filter-panel">
            <CompactFilterRow
              label="类型"
              items={["全部", ...categories]}
              value={selection.category}
              onChange={changeCategory}
            />
            <CompactFilterRow
              label="年龄段"
              items={["全部", ...ages]}
              value={selection.ageLabel}
              onChange={changeAge}
              counts={ageCounts}
            />
          </div>

          <div className="results-heading">
            <div>
              <strong>{filtered.length}</strong>
              <span> 条匹配资料</span>
            </div>
            <div className="results-heading__context">
              <span>{selection.category || "全部"} / {selection.ageLabel || "全部"}</span>
              {editorId && (
                <button type="button" className="science-material-add science-draft-box-trigger" onClick={() => setDraftBoxOpen(true)}>
                  <Inbox size={16} aria-hidden="true" /> 草稿箱
                </button>
              )}
              {editorId && uploadCategory && (
                <button
                  type="button"
                  className="science-material-add"
                  aria-label="添加新材料"
                  title="添加新材料"
                  onClick={() => {
                    setResourceNotice("");
                    setUpload({ draft: createScienceDraft(editorId, uploadCategory), restored: false });
                  }}
                >
                  <Plus size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {resourceNotice ? (
            <div className="lab-route-notice" role="status">
              {resourceNotice}
            </div>
          ) : null}

          {filtered.length ? (
            <>
              <div className={`knowledge-grid${selection.category === "科学诗" || selection.category === "科学故事" ? " knowledge-grid--literature" : ""}`}>
                {filtered.slice(0, visibleCount).map((item) => (
                  <KnowledgeCard
                    key={item.id}
                    item={item}
                    onOpen={() => void openDetail(item)}
                  />
                ))}
              </div>
              {visibleCount < filtered.length ? (
                <button
                  type="button"
                  className="load-more"
                  onClick={() => setVisibleCount((count) => count + 12)}
                >
                  加载更多
                </button>
              ) : null}
            </>
          ) : (
            <div className="state-message state-message--empty">
              <BookOpen size={30} />
              <strong>暂时没有匹配资料</strong>
              <span>可以切换筛选条件或换一个关键词。</span>
            </div>
          )}
        </section>
      </main>

      <AnimatePresence>
        {selectedSummary ? (
          <KnowledgeDetail
            summary={selectedSummary}
            item={selectedItem}
            loading={detailLoading}
            onClose={closeDetail}
          />
        ) : null}
        {materialSuccessNotice ? (
          <motion.div
            className="science-material-success-toast"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
          >
            <span className="science-material-success-toast__wave" aria-hidden="true" />
            <span className="science-material-success-toast__icon" aria-hidden="true">
              <CheckCircle2 size={18} strokeWidth={2.7} />
            </span>
            <span className="science-material-success-toast__copy">
              <strong>{materialSuccessNotice.title}</strong>
              <small>{materialSuccessNotice.description}</small>
            </span>
            <button
              type="button"
              className="science-material-success-toast__close"
              onClick={() => setMaterialSuccessNotice(null)}
              title="关闭提示"
              aria-label="关闭提示"
            >
              <X size={18} />
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {editorId && draftBoxOpen && (
        <ScienceDraftBox key={editorId} accountId={editorId} onClose={() => setDraftBoxOpen(false)} onResume={(draft) => {
          setDraftBoxOpen(false);
          setResourceNotice("");
          setUpload({ draft, restored: true });
        }} />
      )}
      {activeUpload?.draft.category === "科学实验" ? (
        <ExperimentSubmitDialog
          key={activeUpload.draft.id}
          initialDraft={activeUpload.draft}
          restored={activeUpload.restored}
          onClose={() => setUpload(null)}
          onSubmitted={(title, cleared) => {
            setUpload(null);
            setResourceNotice(`《${title}》已提交审核，通过后会在资源库展示。${cleared ? "" : "本机草稿未能清理，可到草稿箱手动删除。"}`);
          }}
        />
      ) : activeUpload ? (
        <ScienceMaterialDialog
          key={activeUpload.draft.id}
          initialDraft={activeUpload.draft}
          restored={activeUpload.restored}
          error={resourceNotice}
          submitting={materialSubmitting}
          onClose={() => setUpload(null)}
          onSubmit={submitMaterial}
        />
      ) : null}

      <SciencePet accountId={initialUser?.id} />
    </div>
  );
}

export function ScienceLab(props:Parameters<typeof ScienceLabContent>[0]){
  return <ScienceSocialProvider><ScienceLabContent key={props.initialUser?.id ?? "anonymous"} {...props}/></ScienceSocialProvider>;
}

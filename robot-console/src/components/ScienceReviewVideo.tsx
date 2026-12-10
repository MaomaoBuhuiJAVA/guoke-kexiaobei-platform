"use client";
import {useState} from "react";
import {playbackFailure} from "@/lib/science-media-diagnostics-client";
import {noteErrorAction} from "@/lib/site-error-report-client";

/** The parent keys this preview by source, so switching submissions clears its error. */
export function ScienceReviewVideo({src, label}: {src:string; label:string}) {
  const [error, setError] = useState("");
  return <><video src={src} controls playsInline preload="metadata" aria-label={label}
    onLoadStart={() => noteErrorAction("video","video_open")}
    onPlay={() => noteErrorAction("video","video_play")}
    onLoadedData={({currentTarget:v}) => setError(v.videoWidth && v.videoHeight ? "" : playbackFailure(true))}
    onError={({currentTarget:v}) => setError(playbackFailure(false, v.error?.code))} />
    {error && <p role="alert">{error}</p>}</>;
}

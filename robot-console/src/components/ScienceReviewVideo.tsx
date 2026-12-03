"use client";
import {useState} from "react";
import {playbackFailure} from "@/lib/science-media-diagnostics-client";

/** The parent keys this preview by source, so switching submissions clears its error. */
export function ScienceReviewVideo({src, label}: {src:string; label:string}) {
  const [error, setError] = useState("");
  return <><video src={src} controls playsInline preload="metadata" aria-label={label}
    onLoadedData={({currentTarget:v}) => setError(v.videoWidth && v.videoHeight ? "" : playbackFailure(true, undefined, v))}
    onError={({currentTarget:v}) => setError(playbackFailure(false, v.error?.code, v))} />
    {error && <p role="alert">{error}</p>}</>;
}

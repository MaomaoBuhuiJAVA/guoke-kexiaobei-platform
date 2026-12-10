"use client";

import {SiteErrorReporting,SiteRuntimeFailure} from "@/components/SiteErrorReporting";
import {SiteFeedback} from "@/components/SiteFeedback";

export default function GlobalError(props:{error:Error;reset:()=>void}) {
  return <html lang="zh-CN"><body><SiteRuntimeFailure {...props} /><SiteErrorReporting /><SiteFeedback /></body></html>;
}

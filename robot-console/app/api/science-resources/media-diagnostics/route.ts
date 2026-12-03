import {buildCommit} from "@/lib/science-failure-log";
import {AuthRequestError, readAuthJson} from "@/lib/auth-request";
import {checkPublicRateLimit} from "@/lib/public-rate-limit";
import {isDiagnosticId, mediaIssueTypes} from "@/lib/science-media-diagnostics";

// Client observations, not authoritative server errors. No public listing or arbitrary messages.
export async function POST(request: Request) {
  if (!request.headers.get("origin")) return new Response(null, {status:403});
  const limited = checkPublicRateLimit(request, "science-media-diagnostics", 30);
  if (limited) return limited;
  try {
    const {id, issue, status, context} = await readAuthJson(request, 512);
    if (!isDiagnosticId(id) || !mediaIssueTypes.some(x => x === issue) || typeof status !== "number" || !Number.isInteger(status) || !(status === 0 || (status >= 100 && status <= 599))) return new Response(null, {status:400});
    const globalLimit = checkPublicRateLimit(new Request(request.url), "science-media-diagnostics-global", 120);
    if (globalLimit) return globalLimit;
    const facts:Record<string,unknown> = {};
    if (context && typeof context === "object" && !Array.isArray(context)) {
      const c=context as Record<string,unknown>;
      for (const [key,max] of Object.entries({readyState:4,networkState:3,errorCode:4,width:65535,height:65535,positionSec:86400,progress:100,bytes:2**40,elapsedMs:86400000})) {
        const n=c[key]; if(typeof n === "number" && Number.isInteger(n) && n>=0 && n<=max) facts[key]=n;
      }
      if (isDiagnosticId(c.assetId)) facts.assetId=c.assetId;
      if (typeof c.folder === "string" && ["poems","stories","supporting","covers","videos"].includes(c.folder)) facts.folder=c.folder;
      if (typeof c.saving === "boolean") facts.saving=c.saving;
    }
    console.warn(JSON.stringify({event:"science_media_client_failure", version:2, build:buildCommit, id, issue, status, context:Object.keys(facts).length ? facts : undefined}));
    return new Response(null, {status:204});
  } catch (e) {return new Response(null, {status:e instanceof AuthRequestError ? e.status : 400});}
}

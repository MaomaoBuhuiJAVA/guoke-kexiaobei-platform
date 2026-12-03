import {AuthRequestError, readAuthJson} from "@/lib/auth-request";
import {checkPublicRateLimit} from "@/lib/public-rate-limit";
import {isDiagnosticId, mediaIssueTypes} from "@/lib/science-media-diagnostics";

// Client observations, not authoritative server errors. No public listing or arbitrary messages.
export async function POST(request: Request) {
  if (!request.headers.get("origin")) return new Response(null, {status:403});
  const limited = checkPublicRateLimit(request, "science-media-diagnostics", 30);
  if (limited) return limited;
  try {
    const {id, issue, status} = await readAuthJson(request, 512);
    if (!isDiagnosticId(id) || !mediaIssueTypes.some(x => x === issue) || typeof status !== "number" || !Number.isInteger(status) || !(status === 0 || (status >= 100 && status <= 599))) return new Response(null, {status:400});
    const globalLimit = checkPublicRateLimit(new Request(request.url), "science-media-diagnostics-global", 120);
    if (globalLimit) return globalLimit;
    console.warn(JSON.stringify({event:"science_media_client_failure", id, issue, status}));
    return new Response(null, {status:204});
  } catch (e) {return new Response(null, {status:e instanceof AuthRequestError ? e.status : 400});}
}

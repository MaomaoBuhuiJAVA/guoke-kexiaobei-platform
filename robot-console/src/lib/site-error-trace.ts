import {randomUUID} from "node:crypto";
import {buildCommit,describeFailure} from "./science-failure-log";
import {isDiagnosticId} from "./science-media-diagnostics";
import {errorStageHeader,errorTraceHeader,isErrorStage,type ErrorFeature,type ErrorIssue} from "./site-error-report";

export function startSiteErrorTrace(request: Request,feature: ErrorFeature) {
  const supplied=request.headers.get(errorTraceHeader);
  const id=isDiagnosticId(supplied) ? supplied : randomUUID();
  const start=performance.now();
  function headers(stage: string) {
    return {[errorTraceHeader]:id,[errorStageHeader]:isErrorStage(feature,stage) ? stage : "request"};
  }
  function fail(stage:string,status:number,error?:unknown,issue:ErrorIssue="server") {
    let detail: Record<string,unknown>|undefined;
    try {detail=error === undefined ? undefined : describeFailure(error);} catch { /* Keep the event if error projection fails. */ }
    console.warn(JSON.stringify({event:"site_feature_failure",version:1,id,build:buildCommit,feature,stage,issue,status,elapsedMs:Math.round(performance.now()-start),detail}));
  }
  function respond<T extends Response>(response:T,stage:string,error?:unknown) {
    if (response.status>=500) {
      fail(stage,response.status,error);
      for (const [key,value] of Object.entries(headers(stage))) response.headers.set(key,value);
    }
    return response;
  }
  return {id,headers,fail,respond};
}

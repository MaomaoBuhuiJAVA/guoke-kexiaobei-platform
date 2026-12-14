import {isDiagnosticId} from "./science-media-diagnostics";
import {errorStageHeader,errorTraceHeader,isErrorAction,isErrorStage,maxErrorActions,parseErrorReport,type ErrorAction,type ErrorFeature,type ErrorIssue,type ErrorReport} from "./site-error-report";

export const errorReportKeys = {enabled:"guoke.diagnostics.enabled.v1",queue:"guoke.diagnostics.queue.v1"};
const retryDelays = [30_000,120_000] as const;
const ttl = 24 * 60 * 60_000;
const queueLimit = 5;
const actionTtl = 5 * 60_000;
type Delivery = "idle"|"queued"|"sending"|"failed"|"sent";
type Snapshot = Readonly<{enabled:boolean;latest:ErrorReport|null;delivery:Delivery}>;
type Pending = {report:ErrorReport; created:number; attempts:number; next:number};
type Capture = Omit<ErrorReport,"id"|"traceId"|"actions"> & {traceId?:string};
type Outcome = boolean | {retryAfterMs?:number;discard?:boolean};
type Dependencies = {
  storage?: Pick<Storage,"getItem"|"setItem"|"removeItem">;
  now:()=>number; online:()=>boolean; id:()=>string;
  send:(report:ErrorReport, signal:AbortSignal)=>Promise<Outcome>;
};
const serverSnapshot: Snapshot = {enabled:true,latest:null,delivery:"idle"};

export function createErrorReporter({storage,now,online,id,send}: Dependencies) {
  const listeners = new Set<()=>void>();
  const active = new Map<string,AbortController>();
  let trail: {feature:ErrorFeature; entries:{action:ErrorAction; time:number}[]}|undefined;
  let queue: Pending[] = [];
  let flushing: Promise<void>|undefined;
  let lastRuntime: {key:string;time:number;traceId:string}|undefined;
  function readEnabled() {
    try {
      return storage?.getItem(errorReportKeys.enabled) !== "0";
    } catch {
      return undefined;
    }
  }
  let persistedChoice = readEnabled() ?? serverSnapshot.enabled;
  let snapshot = {...serverSnapshot,enabled:persistedChoice};
  function update(next: Partial<Snapshot>) {snapshot={...snapshot,...next}; for (const listener of listeners) listener();}
  function currentQueue() {
    try {
      if (storage) {
        const raw = storage.getItem(errorReportKeys.queue);
        if (!raw || raw.length > 15_000) return [];
        const items: unknown = JSON.parse(raw);
        if (Array.isArray(items)) return items.slice(-queueLimit).flatMap((item):Pending[] => {
          const report = parseErrorReport(item?.report);
          if (!report || !Number.isSafeInteger(item.created) || !Number.isSafeInteger(item.next) || !Number.isInteger(item.attempts) || item.attempts < 0 || item.attempts > retryDelays.length) return [];
          return [{report,created:item.created,attempts:item.attempts,next:item.next}];
        });
      }
    } catch { /* A private browsing setting can disallow storage. */ }
    return queue;
  }
  function store(items: Pending[]) {
    queue = items.slice(-queueLimit);
    try {
      if (queue.length) storage?.setItem(errorReportKeys.queue,JSON.stringify(queue));
      else storage?.removeItem(errorReportKeys.queue);
    } catch {storage=undefined;}
  }
  function updateDelivery(report: ErrorReport, delivery: Delivery) {
    if (snapshot.latest?.id === report.id) update({delivery});
  }
  function applyPreference(enabled: boolean) {
    if (enabled) update({enabled:true});
    else {
      for (const controller of active.values()) controller.abort();
      store([]);
      trail=undefined; lastRuntime=undefined;
      update({enabled:false,latest:null,delivery:"idle"});
    }
  }
  function syncPreference() {
    if (!storage) return;
    const enabled = readEnabled();
    if (enabled !== undefined && enabled !== persistedChoice) {
      persistedChoice=enabled;
      applyPreference(enabled);
    }
  }
  function setEnabled(enabled:boolean) {
    try {storage?.setItem(errorReportKeys.enabled,enabled ? "1" : "0"); persistedChoice=enabled;} catch {storage=undefined;}
    applyPreference(enabled);
    if (enabled) void flush();
  }
  function note(feature: ErrorFeature, action: ErrorAction) {
    if (!isErrorAction(feature,action)) return;
    if (trail?.feature !== feature) trail = {feature,entries:[]};
    const entries = trail.entries.filter(entry => now()-entry.time < actionTtl);
    if (entries[entries.length - 1]?.action === action) entries.pop();
    trail.entries = [...entries,{action,time:now()}].slice(-maxErrorActions);
  }
  function capture(input: Capture) {
    syncPreference();
    const key = input.feature === "runtime" ? `${input.stage}:${input.issue}:${input.location?.line}:${input.location?.column}` : undefined;
    if (key && lastRuntime?.key === key && now()-lastRuntime.time < 30_000) return lastRuntime.traceId;
    const traceId = isDiagnosticId(input.traceId) ? input.traceId : id();
    if (snapshot.latest?.traceId === traceId && snapshot.latest.feature === input.feature) return traceId;
    const report = parseErrorReport({id:id(),traceId,feature:input.feature,stage:input.stage,issue:input.issue,status:input.status,location:input.location,
      actions:trail?.feature === input.feature ? trail.entries.filter(entry => now()-entry.time < actionTtl).map(entry=>entry.action) : []});
    if (!report) return traceId;
    if (key) lastRuntime={key,time:now(),traceId};
    if (snapshot.enabled) {
      store([...currentQueue().filter(item=>now()-item.created < ttl),{report,created:now(),attempts:0,next:now()}]);
      update({latest:report,delivery:"queued"});
      void flush();
    } else update({latest:report,delivery:"idle"});
    return traceId;
  }
  async function transmit(report: ErrorReport): Promise<Outcome> {
    const controller = new AbortController();
    active.set(report.id,controller);
    updateDelivery(report,"sending");
    const timer = setTimeout(()=>controller.abort(),10_000);
    try {return await send(report,controller.signal);} catch {return false;}
    finally {clearTimeout(timer); active.delete(report.id);}
  }
  function flush() {
    if (flushing) return flushing;
    syncPreference();
    if (!snapshot.enabled) return Promise.resolve();
    const initial = currentQueue();
    const valid = initial.filter(item=>now()-item.created < ttl);
    if (valid.length !== initial.length) store(valid);
    if (!online() || !valid.some(item=>item.next<=now())) return Promise.resolve();
    flushing=Promise.resolve().then(async()=>{
      for (;;) {
        syncPreference();
        if (!snapshot.enabled || !online()) break;
        const item=currentQueue().find(p=>p.next<=now() && now()-p.created<ttl && !active.has(p.report.id));
        if (!item) break;
        const outcome=await transmit(item.report);
        syncPreference();
        if (!snapshot.enabled) break;
        const rest = currentQueue();
        const delay = retryDelays[item.attempts];
        const retry = outcome !== true && !(typeof outcome === "object" && outcome.discard) && delay !== undefined;
        store(rest.flatMap(p=>p.report.id !== item.report.id ? [p] : retry ? [{...p,attempts:p.attempts+1,next:now()+Math.max(delay,typeof outcome === "object" ? outcome.retryAfterMs ?? 0 : 0)}] : []));
        updateDelivery(item.report,outcome === true ? "sent" : retry ? "queued" : "failed");
      }
    }).finally(()=>{flushing=undefined;});
    return flushing;
  }
  async function sendLatest(previewId:string) {
    syncPreference();
    const report=snapshot.latest;
    if (!report || report.id !== previewId || snapshot.delivery === "sent" || active.has(previewId)) return;
    if (currentQueue().some(item=>item.report.id === report.id)) {await flush(); return;}
    if (!online()) {updateDelivery(report,"failed"); return;}
    const result=await transmit(report);
    updateDelivery(report,result === true ? "sent" : "failed");
  }
  return {capture,note,flush,setEnabled,syncPreference,sendLatest,getSnapshot:()=>snapshot,subscribe(listener:()=>void) {listeners.add(listener);return ()=>listeners.delete(listener);}};
}

function browserId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b=crypto.getRandomValues(new Uint8Array(16));
  b[6]=(b[6]&15)|64; b[8]=(b[8]&63)|128;
  const hex=Array.from(b,x=>x.toString(16).padStart(2,"0")).join("");
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}
// Correlation headers are optional on browsers without secure random IDs.
export function requestErrorTraceId() {
  try {return browserId();} catch {return undefined;}
}
let browser: ReturnType<typeof createErrorReporter>|undefined;
export function browserErrorReporter() {
  if (!browser) {
    let storage: Storage|undefined;
    try {storage=window.localStorage;} catch { /* In-memory operation is still possible. */ }
    browser=createErrorReporter({storage, now:Date.now, online:()=>navigator.onLine!==false,id:browserId,
      async send(report,signal) {
        const response=await fetch("/api/site-error-reports",{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json"},body:JSON.stringify(report),signal});
        if (response.status === 429) return {retryAfterMs:Math.min(ttl,Math.max(30_000,Number(response.headers.get("Retry-After"))*1000||0))};
        if (!response.ok) return {discard:response.status>=400 && response.status<500 && response.status!==408};
        return (await response.json()).ok === true;
      },
    });
  }
  return browser;
}
export const getErrorReportSnapshot = () => browserErrorReporter().getSnapshot();
export const getServerErrorReportSnapshot = () => serverSnapshot;
export const subscribeErrorReport = (listener:()=>void) => browserErrorReporter().subscribe(listener);
export function noteErrorAction(feature:ErrorFeature,action:ErrorAction) {
  try {browserErrorReporter().note(feature,action);} catch { /* Diagnostics never affect the original operation. */ }
}
export function captureSiteError(input:Capture) {
  try {return browserErrorReporter().capture(input);} catch {return isDiagnosticId(input.traceId) ? input.traceId : undefined;}
}
export function withErrorTrace(message:string,id:string|undefined) {
  return id ? `${message}（排查编号：${id}）` : message;
}
export function responseErrorTrace(response:Response,feature:ErrorFeature,fallbackStage:string) {
  const traceId=response.headers.get(errorTraceHeader), stage=response.headers.get(errorStageHeader);
  return {traceId:isDiagnosticId(traceId)?traceId:undefined,stage:isErrorStage(feature,stage)?stage:fallbackStage};
}
export function runtimeIssue(error:unknown): ErrorIssue {
  if (error instanceof TypeError) return "type_error";
  if (error instanceof ReferenceError) return "reference_error";
  if (error instanceof SyntaxError) return "syntax_error";
  if (error instanceof RangeError) return "range_error";
  return "runtime_error";
}

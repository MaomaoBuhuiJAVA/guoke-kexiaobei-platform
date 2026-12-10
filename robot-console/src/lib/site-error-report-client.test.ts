import {expect,it,vi} from "vitest";
import {createErrorReporter, errorReportKeys, runtimeIssue} from "./site-error-report-client";

function fixture() {
  const data = new Map<string,string>();
  const storage = {getItem:(key:string)=>data.get(key) ?? null,setItem:(key:string,value:string)=>{data.set(key,value);},removeItem:(key:string)=>{data.delete(key);}};
  const env = {now:10000,online:true};
  const send = vi.fn(async () => true);
  const dependencies = {storage,now:() => env.now,online:() => env.online,send,id:() => crypto.randomUUID()};
  return {data,env,send,reporter:createErrorReporter(dependencies),dependencies};
}
it("defaults to no network; manual report transmits only pre-viewed technical fields", async () => {
  const {reporter,send,data} = fixture();
  reporter.note("auth","auth_open");
  reporter.note("auth","login_submit");
  reporter.note("auth","13912345678" as never);
  const id = reporter.capture({feature:"auth",stage:"request",issue:"network",password:"do not send"} as Parameters<typeof reporter.capture>[0]);
  expect(reporter.getSnapshot()).toMatchObject({enabled:false,latest:{traceId:id, actions:["auth_open","login_submit"]}});
  expect(send).not.toHaveBeenCalled();
  expect(data.size).toBe(0);
  await reporter.sendLatest(reporter.getSnapshot().latest!.id);
  expect(send).toHaveBeenCalledWith(expect.objectContaining({traceId:id,feature:"auth"}),expect.any(AbortSignal));
  expect(JSON.stringify(send.mock.calls)).not.toContain("do not send");
  expect(reporter.getSnapshot().delivery).toBe("sent");
});
it("recovers a persisted offline report with the same ID and does not mix features", async () => {
  const {reporter,send,data,dependencies,env} = fixture();
  env.online=false;
  reporter.setEnabled(true);
  reporter.note("video","video_play");
  reporter.note("chat","message_send");
  reporter.capture({feature:"chat",stage:"reply",issue:"server"});
  expect(send).not.toHaveBeenCalled();
  const before = reporter.getSnapshot().latest!;
  expect(before.actions).toEqual(["message_send"]);
  expect(data.get(errorReportKeys.queue)).toContain(before.id);
  env.online=true;
  await createErrorReporter(dependencies).flush();
  expect(send).toHaveBeenCalledWith(before,expect.any(AbortSignal));
  expect(data.has(errorReportKeys.queue)).toBe(false);
});
it("backs off failed sends, bounds retries, and stops when opted out", async () => {
  const {reporter,env,send,data} = fixture();
  send.mockResolvedValue(false);
  reporter.setEnabled(true);
  reporter.capture({feature:"chat",stage:"reply",issue:"server"});
  await reporter.flush();
  await reporter.flush();
  expect(send).toHaveBeenCalledTimes(1);
  env.now+=120001;
  await reporter.flush();
  env.now+=120001;
  await reporter.flush();
  env.now+=120001;
  await reporter.flush();
  expect(send).toHaveBeenCalledTimes(3);
  expect(data.has(errorReportKeys.queue)).toBe(false);
  env.online=false;
  reporter.capture({feature:"auth",stage:"request",issue:"server"});
  reporter.setEnabled(false);
  env.online=true;
  await reporter.flush();
  expect(send).toHaveBeenCalledTimes(3);
  expect(data.has(errorReportKeys.queue)).toBe(false);
  expect(reporter.getSnapshot().latest).toBeNull();
});
it("discards an old queue, and recognizes runtime types without reading the raw message", async () => {
  const {reporter,env,send,dependencies} = fixture();
  env.online=false;
  reporter.setEnabled(true);
  reporter.capture({feature:"runtime",stage:"script",issue:runtimeIssue(new TypeError("private detail"))});
  env.online=true;
  env.now+=86400001;
  await createErrorReporter(dependencies).flush();
  expect(send).not.toHaveBeenCalled();
  expect(runtimeIssue({name:"token-1234"})).toBe("runtime_error");
});

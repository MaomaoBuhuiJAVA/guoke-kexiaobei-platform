import { afterEach, expect, it, vi } from "vitest";
import { browserErrorReporter } from "./site-error-report-client";
import { uploadScienceMaterial, uploadScienceVideoWithCover } from "./science-upload-client";

afterEach(() => vi.unstubAllGlobals());

it("uploads through the website, reports progress and returns the durable media path", async () => {
  const open = vi.fn(); let form: FormData | undefined;
  vi.stubGlobal("XMLHttpRequest", class {
    status = 201; responseText = JSON.stringify({url: "/api/media/uploads/science-resources/poems/poem.txt"});
    setRequestHeader() {} getResponseHeader() {return null;}
    upload: {onprogress?: (event: {lengthComputable: boolean; loaded: number; total: number}) => void} = {};
    onload?: () => void; open = open; timeout = 0;
    send(value: FormData) {form = value; this.upload.onprogress?.({lengthComputable: true, loaded: 5, total: 10}); this.upload.onprogress?.({lengthComputable: true, loaded: 10, total: 10}); this.onload?.();}
  });
  const progress: Array<number | null | "saving"> = [];
  const result = await uploadScienceMaterial(new File(["poem"], "poem.txt", {type: "text/plain"}), "poems", value => progress.push(value));
  expect(open).toHaveBeenCalledWith("POST", "/api/science-resources/upload");
  expect(form?.get("folder")).toBe("poems");
  expect(form?.get("file")).toBeInstanceOf(File);
  expect(progress).toEqual([0, 50, "saving", 100]);
  expect(result).toBe("/api/media/uploads/science-resources/poems/poem.txt");
});

it.each([
  "/api/media/uploads/science-resources/covers/96756205-ab3a-4ed4-9b19-96ea737b6ba3-video-cover.jpg",
  "https://example.invalid/cover.jpg",
  undefined,
])("requests and accepts only the server video cover path (%s)", async coverUrl => {
  const url = "/api/media/uploads/science-resources/videos/poem.mp4";
  vi.stubGlobal("XMLHttpRequest", class {
    status = 201; responseText = JSON.stringify({url, coverUrl}); upload = {}; onload?: () => void;
    setRequestHeader() {} open() {} send(form: FormData) {
      expect(form.get("folder")).toBe("videos");
      expect(form.get("videoCover")).toBe("1");
      this.onload?.();
    }
  });
  await expect(uploadScienceVideoWithCover(new File(["video"], "a.mp4"), () => {})).resolves.toEqual({
    url, coverUrl: coverUrl?.startsWith("/api/media/") ? coverUrl : undefined,
  });
});

it("rejects failed or invalid responses instead of claiming the upload is saved", async () => {
  vi.stubGlobal("XMLHttpRequest", class {
    status = 503; responseText = JSON.stringify({error: "文件暂时无法保存"}); upload = {}; onload?: () => void;
    setRequestHeader() {} getResponseHeader() {return null;} open() {} send() {this.onload?.();}
  });
  await expect(uploadScienceMaterial(new File(["poem"], "poem.txt"), "poems", () => {})).rejects.toThrow("文件暂时无法保存");
});
it.each(["null", "[]", "{", JSON.stringify({url: "https://other.example/upload.png"})])("handles a malformed successful response without losing the upload result: %s", async responseText => {
  vi.stubGlobal("XMLHttpRequest", class {
    status = 201; responseText = responseText; upload = {}; onload?: () => void;
    setRequestHeader() {} getResponseHeader() {return null;} open() {} send() {this.onload?.();}
  });
  await expect(uploadScienceMaterial(new File(["poem"], "poem.txt"), "poems", () => {})).rejects.toThrow("文件暂时无法上传");
});
it("rejects oversized files before opening a network request", async () => {
  await expect(uploadScienceMaterial({size: 100*1024*1024 + 1} as File, "videos", () => {})).rejects.toThrow("最多 100 MB");
});
it.each([[413,"文件大小"],[504,"超时"]])("shows the gateway failure for an HTML %s response", async (status, message) => {
  vi.stubGlobal("XMLHttpRequest", class {status=status; responseText="<html>gateway</html>"; upload={}; onload?:()=>void; setRequestHeader(){} getResponseHeader(){return null;} open(){} send(){this.onload?.();}});
  await expect(uploadScienceMaterial(new File(["video"], "a.mp4"), "videos", () => {})).rejects.toThrow(message as string);
});
it("continues past three minutes while data is moving, then bounds the server wait", async () => {
  vi.useFakeTimers();
  try {
    const started: Fake[] = [];
    class Fake {upload: {onprogress?: (e: {lengthComputable:boolean;loaded:number;total:number})=>void;onload?:()=>void}={}; setRequestHeader(){} getResponseHeader(){return null;} open(){} send(){started.push(this);} abort(){} }
    vi.stubGlobal("XMLHttpRequest",Fake);
    const progress=vi.fn(), promise=uploadScienceMaterial(new File(["v"],"v.mp4"),"videos",progress);
    const [xhr] = started;
    for(let i=1;i<=4;i++) {vi.advanceTimersByTime(60_000); xhr.upload.onprogress?.({lengthComputable:true,loaded:i,total:5});}
    xhr.upload.onload?.(); expect(progress).toHaveBeenLastCalledWith("saving");
    vi.advanceTimersByTime(300_000); await expect(promise).rejects.toThrow("处理文件超时");
  } finally {vi.useRealTimers();}
});

it("previews a gateway fault and only sends its fixed fields when automatic sending is enabled",async()=>{
  const fetcher=vi.fn().mockResolvedValue(Response.json({ok:true},{status:201}));vi.stubGlobal("fetch",fetcher);
  vi.stubGlobal("window", {});
  let id="";
  vi.stubGlobal("XMLHttpRequest",class {status=504;responseText="gateway"; upload={};onload?:()=>void;open(){} setRequestHeader(_:string,v:string){id=v;} getResponseHeader(){return null;} send(){this.onload?.();}});
  const reporter=browserErrorReporter();
  reporter.setEnabled(false);
  const submit=()=>uploadScienceMaterial(new File(["v"],"private.mp4"),"videos",()=>{});
  await expect(submit()).rejects.toThrow(`排查编号：${id}`);
  expect(fetcher).not.toHaveBeenCalled();
  expect(reporter.getSnapshot().latest).toEqual({id:expect.any(String),traceId:id,feature:"upload",stage:"transfer",issue:"timeout",status:504,actions:["upload_start"]});
  reporter.setEnabled(true);
  try {
    await expect(submit()).rejects.toThrow(`排查编号：${id}`);
    await reporter.flush();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0][0]).toBe("/api/site-error-reports");
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual(reporter.getSnapshot().latest);
    expect(fetcher.mock.calls[0][1].body).not.toMatch(/private|mp4|bytes|videos/);
    expect(reporter.getSnapshot().delivery).toBe("sent");
  } finally {reporter.setEnabled(false);}
});

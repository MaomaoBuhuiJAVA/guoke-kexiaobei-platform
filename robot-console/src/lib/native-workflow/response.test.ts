import {expect,it,vi} from "vitest";
vi.mock("./run",()=>({runTeachingWorkflow:vi.fn()}));
import {runTeachingWorkflow} from "./run";
import {nativeTeachingResponse} from "./response";

it.each(["text/event-stream","application/json"])("logs safely and returns the same trace ID for a failed %s reply",async accept=>{
  const id=crypto.randomUUID();
  const req=new Request("https://guokeey.cn/api/ai-chat",{headers:{accept,"x-guoke-error-id":id}});
  vi.mocked(runTeachingWorkflow).mockRejectedValueOnce(new TypeError("child name and private text"));
  const warning=vi.spyOn(console,"warn").mockImplementation(()=>{});
  try {
    const response=await nativeTeachingResponse(req,{message:"a child's question"});
    const output=await response.text();
    expect(response.headers.get("x-guoke-error-id")).toBe(id);
    expect(response.status).toBe(accept === "text/event-stream" ? 200 : 503);
    expect(output).toContain(accept === "text/event-stream" ? '"type":"error"' : '"error":');
    const logged=String(warning.mock.calls[0][0]);
    expect(JSON.parse(logged)).toMatchObject({event:"site_feature_failure",id,feature:"chat",stage:"reply",status:503,detail:{type:"TypeError"}});
    expect(logged).not.toMatch(/child|private/u);
  } finally {warning.mockRestore();}
});

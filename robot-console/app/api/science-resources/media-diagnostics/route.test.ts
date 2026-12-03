import {afterEach, describe, expect, it, vi} from "vitest";
import {POST} from "./route";
const id = "de84a0fc-24fe-47b1-a837-ae341cca5572";
function req(data: unknown, origin = "http://localhost") {
  return new Request("http://localhost/api/science-resources/media-diagnostics", {method:"POST", headers:{origin,"Content-Type":"application/json"},body:JSON.stringify(data)});
}
afterEach(() => vi.restoreAllMocks());
describe("bounded client observations", () => {
  it("logs only approved fields, no media URLs or extra client metadata", async () => {
    const log=vi.spyOn(console,"warn").mockImplementation(()=>{});
    const r=await POST(req({id,issue:"playback_no_picture",status:0,url:"private.mp4",token:"secret",context:{width:0,readyState:2,assetId:"private.mp4",errorCode:12,url:"private.mp4"}}));
    expect(r.status).toBe(204);
    expect(JSON.parse(log.mock.calls[0][0])).toEqual({version:2, context:{width:0,readyState:2},event:"science_media_client_failure",id,issue:"playback_no_picture",status:0});
  });
  it("rejects foreign origins, free text, fake IDs and overlong bodies without logging", async () => {
    const log=vi.spyOn(console,"warn").mockImplementation(()=>{});
    const data={id,issue:"playback_decode",status:0};
    expect((await POST(req(data,"https://other.example"))).status).toBe(403);
    expect((await POST(req({...data,extra:"x".repeat(513)}))).status).toBe(413);
    for (const change of [{id:"bad\n"},{issue:"private.mp4"},{status:"503"}]) expect((await POST(req({...data,...change}))).status).toBe(400);
    expect(log).not.toHaveBeenCalled();
  });
});

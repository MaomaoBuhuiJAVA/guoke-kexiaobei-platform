import {expect,it} from "vitest";
import {describeFailure} from "./science-failure-log";
import {withPlayableScienceVideo} from "./science-video";

it("projects useful nested signatures and deployable source positions without private exception text",()=>{
  const cause={code:"ENOSPC",message:"no space left on device private.mp4",stack:"Error: private.mp4\n    at fn (/opt/guoke/releases/id/.next/server/chunks/512.js:2:123)"};
  const d=describeFailure({name:"TypeError",message:"https://signed.invalid/?token=private",cause});
  expect(d).toMatchObject({type:"TypeError",cause:{code:"ENOSPC",signatures:["disk_full"],frames:[".next/server/chunks/512.js:2:123"]}});
  expect(JSON.stringify(d)).not.toMatch(/signed|private|opt\/guoke/);
});
it("captures real probe failure, exit code and deadline without command arguments", async()=>{
  const facts={}; const file=new File(["private-invalid-video"],"private-title.mp4",{type:"video/mp4"});
  try {await withPlayableScienceVideo(file, 1024, async()=>{}, undefined, v=>Object.assign(facts,v)); throw Error("unexpected success");}
  catch(e){expect(facts).toMatchObject({tool:"ffprobe",timeoutMs:12000,exitCode:expect.any(Number)}); const d=describeFailure(e);expect(d).toMatchObject({cause:{signatures:expect.arrayContaining(["invalid_media_data"])}});expect(JSON.stringify(d)).not.toMatch(/private-title|guoke-science-video|protocol_whitelist/);}
});

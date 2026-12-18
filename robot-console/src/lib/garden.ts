import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import QRCode from "qrcode";

export const gardenDir = "/var/lib/guoke/artifacts/garden";
export const noCache = {"Cache-Control":"private, no-store"};
export const config = async (event="main"): Promise<{revision:number; codes:string[]; removed:number[]}> =>
  JSON.parse(await readFile(path.join(gardenDir, /^[0-9a-f]{12}$/.test(event) ? "config-"+event+".json" : "config.json"), "utf8"));

export function gardenQR(code:string,event="main") {
  return QRCode.toString("https://guokeey.cn/garden" + (event==="main"?"":"?event="+event) + (code ? "#" + code : ""), {type:"svg", margin:4});
}

let active = 0;
export async function performAction(payload:Record<string, unknown>, admin:boolean,actor="") {
  if (active >= 10) return {error:"当前访问人数较多，请稍后重试"};
  active++;
  try {
    return await new Promise<Record<string,unknown>>((resolve,reject)=>{
      const child=execFile("/usr/bin/python3",["-I",path.join(process.cwd(),"garden-actions.py")],
        {cwd:gardenDir,timeout:12000,maxBuffer:8388608,encoding:"utf8",env:{LANG:"C.UTF-8",NODE_ENV:"production"}},
        (error,stdout)=>{
          if (error) return reject(error);
          try { resolve(JSON.parse(stdout)); } catch { reject(new Error("活动数据读取失败")); }
        });
      child.stdin?.on("error",reject);
      child.stdin?.end(JSON.stringify({payload,admin,actor}));
    });
  } finally { active--; }
}



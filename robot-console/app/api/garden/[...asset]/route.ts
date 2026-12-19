import { canReviewSubmissions } from "@/lib/review-access";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getSessionUser } from "@/lib/auth";
import { config, gardenDir, gardenQR, noCache } from "@/lib/garden";

export const dynamic="force-dynamic";
export async function GET(req:Request,{params}:{params:Promise<{asset:string[]}>}){
  const name=(await params).asset.join("/");
  if(/^qr\/(-1|\d+|end)$/.test(name)){
    if(!canReviewSubmissions(await getSessionUser()))return new Response(null,{status:403,headers:noCache});
    const event=new URL(req.url).searchParams.get("event")||"main";
    if(!/^(main|[0-9a-f]{12})$/.test(event))return new Response(null,{status:404});
    const {codes,removed}=await config(event);
    const n=name==="qr/end"?codes.length-1:Number(name.slice(3));
    if(n>=codes.length||removed.includes(n))return new Response(null,{status:404});
    return new Response(await gardenQR(n===-1?"":codes[n],event),{headers:{...noCache,"Content-Type":"image/svg+xml"}});
  }
  if(!/^(?:logo\.jpg|map\.png|sheep\.svg|art\/(?:shop\d{1,2}\.jpg|\d{1,2}\.svg)|\d{1,2}\.mp3|media\/[0-9a-f]{24}\.(?:jpg|mp3))$/.test(name))
    return new Response(null,{status:404});
  const file=await readFile(path.join(gardenDir,name)).catch(()=>null);
  if(!file)return new Response(null,{status:404});
  const type=name.endsWith("svg")?"image/svg+xml":name.endsWith("jpg")?"image/jpeg":name.endsWith("png")?"image/png":"audio/mpeg";
  const headers={"Content-Type":type,"Cache-Control":"private, max-age=3600","Accept-Ranges":"bytes","X-Content-Type-Options":"nosniff"};
  const range=req.headers.get("range");
  if(range&&type==="audio/mpeg"){
    const match=/^bytes=(\d+)-(\d*)$/.exec(range);
    const start=Number(match?.[1]),end=match?.[2]?Math.min(file.length-1,Number(match[2])):file.length-1;
    if(!match||start>end)return new Response(null,{status:416});
    return new Response(new Uint8Array(file.subarray(start,end+1)),{status:206,headers:{...headers,"Content-Range":'bytes '+start+'-'+end+'/'+file.length,"Content-Length":String(end-start+1)}});
  }
  return new Response(new Uint8Array(file),{headers});
}


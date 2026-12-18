import { requireAdmin } from "@/lib/auth";
import { config, gardenQR, noCache, performAction } from "@/lib/garden";

const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:noCache});
const supported=new Set(["info","version","join","state","scan","answer","vote","stats","stationInfo","stationSave","movePins","removeStation","restoreStation"]);
const publicActions=new Set(["join","state","scan","answer","vote"]);
const limits=new Map<string,{end:number;count:number}>();

function limited(req:Request, action:string){
  const now=Date.now();
  const key=(req.headers.get("x-real-ip")||"shared")+action;
  let item=limits.get(key);
  if(!item||item.end<now){
    if(limits.size>10000)limits.clear();
    item={end:now+60000,count:0};limits.set(key,item);
  }
  return ++item.count > (action==="scan"?500:action==="join"?180:600);
}

export async function POST(req:Request){
  if(!["https://guokeey.cn","https://www.guokeey.cn"].includes(req.headers.get("origin")||"")
    || req.headers.get("content-type")!=="application/json")return reply({error:"请求来源不正确"},403);
  const length=Number(req.headers.get("content-length"));
  if(!length||length>6000000)return reply({error:"请检查文件大小"},413);
  const payload=await req.json().catch(()=>null);
  if(!payload||!supported.has(payload.a))return reply({error:"无效操作"},400);
  try{
    if(payload.a==="version")return reply({revision:(await config()).revision});
    if(limited(req,payload.a))return reply({error:"操作过于频繁，请稍后重试"},429);
    const admin=!publicActions.has(payload.a)&&!!(await requireAdmin());
    if(!admin&&!publicActions.has(payload.a)&&payload.a!=="info" && (typeof payload.key!=="string" || !payload.key))
      return reply({error:"请先登录教师看板"},403);
    const data=await performAction(payload,admin);
    if(payload.a==="stationInfo"&&typeof data.code==="string")data.svg=await gardenQR(data.code);
    return reply(data,data.error?400:200);
  }catch{return reply({error:"活动暂时不可用，请稍后再试"},503);}
}


import { canReviewSubmissions } from "@/lib/review-access";
import { completeModel } from "@/lib/native-workflow/model";
import { getSessionUser } from "@/lib/auth";
import { config, gardenQR, noCache, performAction } from "@/lib/garden";

const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:noCache});
const supported=new Set(["advice","overview","transfer","resume","again","office","apply","review","school","createEvent","status","info","version","join","state","scan","answer","vote","stats","stationInfo","stationSave","movePins","removeStation","restoreStation"]);
const publicActions=new Set(["join","state","scan","answer","vote","transfer","resume","again"]);
const limits=new Map<string,{end:number;count:number}>();

function limited(req:Request, action:string){
  const now=Date.now();
  const key=(req.headers.get("x-real-ip")||"shared")+action;
  let item=limits.get(key);
  if(!item||item.end<now){
    if(limits.size>10000)limits.clear();
    item={end:now+60000,count:0};limits.set(key,item);
  }
  return ++item.count > (action==="advice"?5:action==="scan"?500:action==="join"?180:600);
}

export async function POST(req:Request){
  if(!["https://guokeey.cn","https://www.guokeey.cn"].includes(req.headers.get("origin")||"")
    || req.headers.get("content-type")!=="application/json")return reply({error:"请求来源不正确"},403);
  const length=Number(req.headers.get("content-length"));
  if(!length||length>6000000)return reply({error:"请检查文件大小"},413);
  const payload=await req.json().catch(()=>null);
  if(!payload||!supported.has(payload.a))return reply({error:"无效操作"},400);
  const event=payload.event??"main";
  if (typeof event!=="string" || !/^(main|[0-9a-f]{12})$/.test(event))return reply({error:"无效场次"},400);
  try{
    if(payload.a==="version")return reply({revision:(await config(event)).revision});
    if(limited(req,payload.a))return reply({error:"操作过于频繁，请稍后重试"},429);
    const user=publicActions.has(payload.a)?null:await getSessionUser();
    const manager=canReviewSubmissions(user);
    if(!user&&!publicActions.has(payload.a)&&!["info","office"].includes(payload.a) && (typeof payload.key!=="string" || !payload.key))
      return reply({error:"请先登录教师看板"},403);
    if(payload.a==="advice"){
      if(!manager)return reply({error:"仅限游园管理人员生成教研建议"},403);
      const counts:unknown=payload.metrics;
      if(!Array.isArray(counts)||counts.length<10||counts.length>1204||(counts.length-4)%6||
        !counts.every(v=>Number.isSafeInteger(v)&&v>=0&&v<1000000))
        return reply({error:"无效的汇总数据"},400);
      const advice=await completeModel({messages:[
        {role:"system",content:"你是幼儿园科学教研助手。根据游园汇总数字，给教师写一份300字以内的教研建议。引用站号，分清观察和推测，给出3条亲子互动、材料和现场组织方面的可执行建议。没有数据的地方不得虚构，不推断排队情况和儿童能力。"},
        {role:"user",content:"前四项是出发家庭、完赛家庭、完成趟数、总票数。之后每六项是一站的站号、首站家庭、到站家庭、得章家庭、再玩得章家庭、最爱票数。数据如下。"+JSON.stringify(counts)}
      ],maxTokens:900,thinking:false,signal:req.signal});
      return reply({advice});
    }
    const data=await performAction(payload,manager,user?.id);
    if(payload.a==="stationInfo"&&typeof data.code==="string")data.svg=await gardenQR(data.code,event);
    return reply(data,data.error?400:200);
  }catch{return reply({error:"活动暂时不可用，请稍后再试"},503);}
}


import topicIndex from "@/data/science-topic-index.json";
import packaged from "@/data/science-knowledge.json";
import type { ScienceKnowledgeSummary } from "@/lib/science-types";

// The HTTP request is constant across all searches. No query, document,
// metadata, account or dynamic catalogue text can enter the embedding batch.
const anchors = [
  {subject:"水循环", text:"水滴蒸发凝结成云雨", category:"科学故事", topic:"水科学与气象自然", title:/^(小水滴的旅行|雨从哪里来)$/u},
  {subject:"磁石吸附", text:"磁铁吸引铁制物品", category:"科学诗", topic:"磁力", title:/磁铁/u},
  {subject:"光线遮挡", text:"物体挡住光形成影子", category:"科学诗", topic:"光影", title:/影子/u},
  {subject:"空气流动", text:"流动的空气形成风", category:"科学诗", topic:"风", title:/风/u},
  {subject:"盐水浮力", text:"鸡蛋在盐水中漂浮", category:"科学实验", topic:"水与液体", title:/浮.*鸡蛋/u},
];
const localMatches = new Map(Object.entries(topicIndex));
const subjects = anchors.map(anchor=>anchor.subject);
const vocabulary = [...subjects, ...anchors.map(anchor=>anchor.text)];
const approved = new Map(packaged.map(item=>[item.id,item]));
const lookup = /^(?:请)?(?:帮我)?(?:找|查找|搜索|检索|推荐)(?:一首|一个|一篇|一项)?(?:园本|资料库)?(托班|小班|中班|大班)(?:关于)?([\u4e00-\u9fff]{2,6}?)的?(科学诗|科学故事|科学实验)[。？！]?$/u;
type Matches = Map<string, typeof anchors[number]>;
type Cache = {url:string; model:string; expires:number; ready:Promise<Matches>};
let cache: Cache | undefined;

function normalizedVectors(raw:unknown) {
  if (!Array.isArray(raw) || raw.length !== vocabulary.length) throw new Error("Invalid batch");
  const rows:number[][] = [];
  let size = 0;
  for (const {index,embedding} of raw) {
    if (!Number.isInteger(index) || index < 0 || index >= vocabulary.length || rows[index]
      || !Array.isArray(embedding) || !embedding.length || embedding.length > 4096
      || (size && size !== embedding.length) || !embedding.every(Number.isFinite)) throw new Error("Invalid vector");
    size = embedding.length;
    const length = Math.hypot(...embedding);
    if (!length || !Number.isFinite(length)) throw new Error("Invalid norm");
    rows[index] = embedding.map(v=>v/length);
  }
  return rows;
}

async function buildIndex(url:string, model:string, signal:AbortSignal):Promise<Matches> {
  const key = process.env.GUOKE_EMBEDDING_API_KEY?.trim();
  const response = await fetch(url,{
    method:"POST", redirect:"error", signal, cache:"no-store",
    headers:{"Content-Type":"application/json", ...(key ? {Authorization:`Bearer ${key}`} : {})},
    body:JSON.stringify({model,input:vocabulary}),
  });
  if (!response.ok || Number(response.headers.get("content-length")) > 1_000_000) {
    await response.body?.cancel();
    throw new Error("Embedding service unavailable");
  }
  const rows = normalizedVectors((await response.json()).data);
  const matches:Matches = new Map();
  subjects.forEach((term,i)=>{
    const [first,second] = anchors.map((anchor,j)=>({
      anchor, score: rows[i].reduce((sum,v,k)=>sum+v*rows[subjects.length+j][k],0),
    })).sort((a,b)=>b.score-a.score);
    // Even a high score cannot route a phrase to a different teaching topic.
    if (first.anchor.subject === term && first.score >= 0.78 && first.score - second.score >= 0.05) {
      matches.set(term,first.anchor);
    }
  });
  return matches;
}

// Single in-flight batch per process, with a short negative cache on errors.
function indexFor(url:string, model:string) {
  if (cache?.url === url && cache.model === model && Date.now() < cache.expires) return cache.ready;
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_,reject)=>{
    timer = setTimeout(()=>{controller.abort(); reject(new Error("Embedding timeout"));}, 800);
  });
  const ready = Promise.race([buildIndex(url,model,controller.signal),timeout])
    .catch(()=>{
      if (cache?.ready === ready) cache.expires = Date.now() + 30_000;
      return new Map<string, typeof anchors[number]>();
    })
    .finally(()=>clearTimeout(timer));
  cache = {url, model, ready, expires:Date.now() + 3_600_000};
  return ready;
}

/** Optional, server-only recall for a small set of first-turn public resource lookups. */
export async function semanticFallback<T extends ScienceKnowledgeSummary>(
  items:readonly T[], query:string, limit:number,
):Promise<T[]> {
  const mode = process.env.GUOKE_SEMANTIC_SEARCH;
  if (typeof window !== "undefined" || (mode !== "1" && mode !== "offline") || query.length > 36) return [];
  const request = lookup.exec(query);
  if (!request) return [];
  const [,age,phrase,category] = request;
  const subject = mode === "offline" ? localMatches.get(phrase) : phrase;
  if (!subject) return [];
  const scope = anchors.find(anchor=>anchor.subject === subject && anchor.category === category);
  if (!scope) return [];
  const candidates = items.filter(item=>{
    const source = approved.get(item.id);
    return source && source.title === item.title && source.topic === item.topic && source.ageLabel === item.ageLabel
      && source.category === item.category && item.category === category && item.ageLabel === age
      && item.topic === scope.topic && scope.title.test(item.title);
  });
  if (!candidates.length) return [];
  if (mode === "offline") return candidates.slice(0, limit);
  const url = process.env.GUOKE_EMBEDDING_URL?.trim();
  const model = process.env.GUOKE_EMBEDDING_MODEL?.trim();
  if (!url || !model || !URL.canParse(url)) return [];
  const target = new URL(url);
  const local = ["localhost","127.0.0.1","[::1]"].includes(target.hostname);
  if (target.username || target.password || target.search || target.hash || !target.pathname.endsWith("/embeddings")
    || !(target.protocol === "https:" || (local && target.protocol === "http:"))) return [];
  return (await indexFor(url,model)).has(subject) ? candidates.slice(0,limit) : [];
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { accountStats } from "@/lib/science-games/progress";
import { useGameProgress } from "./GameProvider";
import { parkGames, themes, type ParkGame, type Topic } from "./park-catalog";
import { useParkPreferences } from "./park-preferences";
import "./park.css";

const art = "/assets/science-games/park";
const stars = [[47.6,15,25,10],[79,68,28,-9],[53,73,16,20],[8,46,18,-15],[75,24,16,0],[48,80,17,45],[85,17,14,25],[36,81,11,15]];
const destinations = [["sprout","我的成长","/games/growth"],["cup","排行榜","/games/leaderboard"],["book","资源库","/lab"]];
type Filter = Topic | "favorites";

function Icon({ name }: {name:string}) {
  return <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <use href={`${art}/icons.svg#${name}`} />
  </svg>;
}

function parallax(event: PointerEvent<HTMLElement>, card: boolean) {
  if (event.pointerType !== "mouse") return;
  const el=event.currentTarget;
  const r=el.getBoundingClientRect();
  const x=(event.clientX-r.left)/r.width-.5, y=(event.clientY-r.top)/r.height-.5;
  el.style.setProperty(card?"--tx":"--x", x*(card?8:20)+"px");
  el.style.setProperty(card?"--ty":"--y", y*(card?6:10)+"px");
  if(card) el.style.setProperty("--turn", x*4+"deg");
}

function resetParallax(event: PointerEvent<HTMLElement>) {
  for(const key of ["--tx","--ty","--x","--y","--turn"])event.currentTarget.style.removeProperty(key);
}

function burst(source: HTMLElement) {
  if(!source.animate)return;
  const host=source.closest<HTMLElement>("dialog, .science-park");
  if(!host)return;
  const r=source.getBoundingClientRect();
  const offset=host.tagName==="DIALOG"?host.getBoundingClientRect():{left:0,top:0};
  for(let i=0;i<14;i++){
    const dot=document.createElement("i");
    dot.className="particle dot";
    if(host.tagName==="DIALOG")dot.style.position="absolute";
    dot.setAttribute("aria-hidden","true");
    dot.style.left=r.left-offset.left+r.width/2+"px";
    dot.style.top=r.top-offset.top+r.height/2+"px";
    dot.style.backgroundColor=["#ff7041","#ffd451","#19b9c9","#fc82a2","#96d94e"][i%5];
    const a=Math.PI*2*i/14, x=Math.sin(a)*(40+Math.random()*65), y=Math.cos(a)*(40+Math.random()*65);
    host.append(dot);
    const flight=dot.animate([{transform:"scale(.1)"},{transform:`translate(${x*.85}px,${y*.9-35}px) rotate(90deg)`,offset:.55},
      {transform:`translate(${x}px,${y}px) rotate(200deg) scale(.5)`,opacity:0}],{duration:600+Math.random()*250,easing:"ease-out"});
    flight.onfinish=flight.oncancel=()=>dot.remove();
  }
}

function Illustration({game}:{game:ParkGame}) {
  return <div className="art" aria-hidden="true">
    <div className="scenery" style={{backgroundImage:`url(${art}/scene${game.scene}.webp)`}} />
    <div className="shimmer"><b/><b/><b/></div>
    <div className="model"><Image src={game.image} alt="" width={690} height={460} unoptimized draggable={false}/></div>
    <span className="sprinkles">{[0,1,2,3].map(i=><i key={i}>
      {game.topic==="drop"||game.id==="color-lab"?<b/>:<Icon name={game.topic==="leaf"||game.id==="ramp"?"leaf":"star"}/>}
    </i>)}</span>
  </div>;
}

function Hero({motion,choose}:{motion:boolean;choose:()=>void}) {
  return <section className="sky" aria-label="科小贝的飞行实验" onPointerMove={motion?e=>parallax(e,false):undefined} onPointerLeave={resetParallax}>
    <div className="view" aria-hidden="true"/>
    <svg className="flightpath" viewBox="0 0 1440 344" preserveAspectRatio="none" aria-hidden="true">
      <path d="M564 252Q626 253 667 218C752 145 695 123 676 157C651 199 769 231 867 167Q909 139 971 158"/>
      <path d="M1037 174C1190 209 1251 108 1203 82C1159 58 1154 144 1239 119Q1374 75 1489 -10"/>
    </svg>
    <div id="decor" aria-hidden="true">
      {stars.map(([x,y,w,a],i)=><span key={i} className="spark" style={{left:x+"%",top:y+"%",width:w,"--angle":a+"deg",animationDelay:-i*.53+"s"} as CSSProperties}>{i<4?<Icon name="star"/>:<b/>}</span>)}
      {[4,7,39,44,73,80,95].map((x,i)=><span key={x} className="skybubble" style={{left:x+"%",width:15+i*19%23,aspectRatio:1,animationDelay:-(1+i*2.4)+"s",animationDuration:8+i%4+"s"}}/>)}
    </div>
    <div className="skyIn wrap">
      <div className="txt">
        <h1 aria-label="今天，玩点科学！"><span className="word" aria-hidden="true">今天，</span><span className="word" aria-hidden="true">玩点<em>科学</em><em className="exc">！</em></span><svg viewBox="0 0 50 52" className="rays" aria-hidden="true"><path d="M40 28l-4-19M25 35L9 21M19 48L5 46"/></svg></h1>
        <p>和科小贝一起，动手解开 <b>{parkGames.length}</b> 个科学小谜题</p>
        <button className="press roll" id="roll" aria-haspopup="dialog" onClick={choose}><i><Icon name="die"/></i>随机玩一个<i><Icon name="chev"/></i></button>
      </div>
      <button id="plane" aria-label={motion?"点一下，和科小贝一起飞":"随机玩一个"} onClick={e=>{
        const plane=e.currentTarget;
        if(!motion||!plane.animate){choose();return}
        if(plane.getAnimations?.().length)return;
        burst(plane);
        plane.animate([{transform:"none"},{transform:"translate(3%,6%) rotate(-5deg)",offset:.18},{transform:"translate(-6%,-5%) rotate(5deg)",offset:.5},{transform:"none"}],{duration:980,easing:"ease-in-out"});
      }}>
        <span className="floating"><Image src={art+"/hero.webp"} alt="" draggable={false} id="hero" width={1040} height={693} unoptimized loading="eager"/></span>
      </button>
    </div>
    <svg className="swell" viewBox="0 0 1440 42" preserveAspectRatio="none" aria-hidden="true"><path d="M0 23Q84 -7 186 16T401 18Q470 3 600 20T835 18Q935 -2 1045 19T1255 15Q1353 -7 1440 23V42H0Z"/></svg>
  </section>;
}

export function GamesHome() {
  const { progress }=useGameProgress();
  const { completedToday }=accountStats(progress);
  const { motion, favorites, levels, toggleMotion, toggleFavorite }=useParkPreferences();
  const [filter,setFilter]=useState<Filter>("grid");
  const [choice,setChoice]=useState<ParkGame|null>(null);
  const [notice,setNotice]=useState("");
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const pool=parkGames.filter(g=>filter==="grid"||(filter==="favorites"?favorites.has(g.id):g.topic===filter));
  const eligible=pool.length?pool:parkGames;

  useEffect(()=>{
    const anchor=window.location.hash.slice(1);
    if(parkGames.some(g=>g.anchor===anchor))document.getElementById(anchor)?.scrollIntoView({block:"center",behavior:"instant"});
    return ()=>{if(timer.current)clearTimeout(timer.current)};
  },[]);
  useEffect(()=>{
    if(choice&&dialog.current){
      if(!dialog.current.open)dialog.current.showModal();
      const picture=dialog.current.querySelector<HTMLElement>(".art");
      if(motion&&picture)burst(picture);
    }
  },[choice,motion]);
  function toast(text:string){
    if(timer.current)clearTimeout(timer.current);
    setNotice(text);
    timer.current=setTimeout(()=>setNotice(""),1700);
  }
  function choose(){
    const list=eligible.length>1?eligible.filter(g=>g.id!==choice?.id):eligible;
    setChoice(list[Math.floor(Math.random()*list.length)]);
  }
  function reset(){
    setFilter("grid");
    window.scrollTo({top:0,behavior:motion?"smooth":"instant"});
  }
  return <div className={"science-park"+(motion?"":" still")} id="park">
    <header className="mast"><div className="wrap bar">
      <button type="button" className="brand" aria-label="科小贝乐园，回到顶部" onClick={reset}>
        <Image src={art+"/mark.webp"} alt="" id="mark" width={43} height={44} unoptimized/><span>科小贝<em>乐园</em></span>
      </button>
      <nav aria-label="科学乐园导航">
        <Link href="/games" aria-current="page" onClick={event=>{event.preventDefault();reset()}}><Icon name="games"/><span>科学乐园</span></Link>
        {destinations.map(([icon,name,path])=><Link aria-label={name} key={path} href={path}><Icon name={icon}/><span>{name}</span></Link>)}
      </nav>
      <div className="more">
        <button id="motion" className="press" aria-label={motion?"暂停动效":"开启动效"} title={motion?"暂停动效":"开启动效"} onClick={()=>{toggleMotion();toast(motion?"动效已暂停":"动效已开启")}}><Icon name={motion?"pause":"play"}/></button>
        <Link className="press home" href="/" aria-label="返回科小贝首页"><Icon name="home"/><span>返回首页</span></Link>
      </div>
    </div></header>
    <main id="top">
      <Hero choose={choose} motion={motion}/>
      <section className="wrap collection" aria-label="游戏列表">
        <div className="toolrow">
          <div className="scrolltabs"><div className="cats" role="group" aria-label="游戏主题">
            {themes.map(([topic,name])=><button className="cat press" data-topic={topic} key={topic} aria-pressed={filter===topic} onClick={()=>setFilter(topic)}><Icon name={topic}/>{name}</button>)}
          </div></div>
          <button id="saved" className="press" aria-pressed={filter==="favorites"} onClick={()=>setFilter(filter==="favorites"?"grid":"favorites")}>
            <i><Icon name="heart"/></i><span>我的收藏</span><b id="num">{favorites.size||null}</b>
          </button>
        </div>
        <span className="sr" aria-live="polite">共 {pool.length} 款游戏</span>
        <div className={"tiles"+(pool.length%4===2?" full":"")} id="games" key={filter}>
          {pool.map((g,index)=>{
            const liked=favorites.has(g.id);
            const record=levels[g.id]?`本机已过 ${levels[g.id]}/3 关`:completedToday.some(id=>id===g.id)?"今天已完成":"";
            return <article id={g.anchor} data-slug={g.id} className="card" key={g.id} style={{"--paint":g.color,"--order":Math.min(index,6)} as CSSProperties}
              onPointerMove={motion?e=>parallax(e,true):undefined} onPointerLeave={resetParallax}>
              {/* A document navigation keeps standalone games and the card fragment in sync. */}
              <a href={g.href} className="launch" aria-label={"开始"+g.title}>
                <Illustration game={g}/>
                {record&&<small className="record">{record}</small>}
                <div className="caption"><div><h2>{g.title}</h2><p>{g.question}</p></div><span className="start"><Icon name="play"/></span></div>
              </a>
              <button className="like" type="button" aria-label={(liked?"取消收藏":"收藏")+g.title} aria-pressed={liked} onClick={event=>{
                if(!liked&&motion)burst(event.currentTarget);
                const kept=toggleFavorite(g.id);
                toast((liked?"已取消收藏":"已加入我的收藏")+(kept?"":" · 仅本次有效"));
              }}><Icon name="heart"/></button>
            </article>
          })}
        </div>
        {!pool.length&&<div id="empty"><i><Icon name="heart"/></i><h2>收藏夹还是空的</h2><p>点一下游戏右上角的小爱心，把它留在这里。</p><button className="press" id="all" onClick={()=>setFilter("grid")}>去挑游戏</button></div>}
      </section>
    </main>
    <div className="parkFoot" aria-hidden="true"><span/><i><Icon name="star"/></i>科小贝乐园<i><Icon name="star"/></i><span/></div>
    <dialog id="lucky" ref={dialog} aria-labelledby="chosen" onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}} onClose={()=>setChoice(null)}>
      {choice&&<div className="surprise">
        <button className="press close" aria-label="关闭" onClick={()=>dialog.current?.close()}><Icon name="close"/></button>
        <div className="lucklabel">这次就玩</div>
        <div className="luckybox" key={choice.id}><Illustration game={choice}/></div>
        <h2 id="chosen">{choice.title}</h2><p className="ask">{choice.question}</p>
        <div className="decision">{eligible.length>1&&<button className="press" id="again" onClick={choose}><Icon name="shuffle"/>换一个</button>}
          <a id="launch" className="press" href={choice.href}><Icon name="play"/>开始玩</a></div>
      </div>}
    </dialog>
    <div id="toast" className={notice?"on":""} role="status">{notice}</div>
  </div>;
}

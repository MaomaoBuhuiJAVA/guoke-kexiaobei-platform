// 同一扇区只运行一个关卡，切换、重置和切出时取消手势。
const island={}, slices={
 bug:[46,95,343,245],bee:[460,43,330,301],paper:[852,40,356,337],
 apple:[29,439,364,336],pumpkin:[426,418,382,357],car:[829,491,398,253],
 bear:[27,816,364,421],cub:[460,894,286,334],garage:[801,863,427,349]
};
function cut(key,x,y,w,h){
 const rect=slices[key];if(!rect||!pics.pieces)return;
 c.drawImage(pics.pieces,...rect,ir(x-w/2),ir(y-h/2),ir(w),ir(h))
}
let activeId=1,game=null,wonTime=0,lastFrame='',drag=null,stageY=0;
const lvKey='guoke.scienceIsland.levels.v1';
const badges={};
function medals(i){return badges[i]||0}
function mergeBadges(raw){
 try{
   const saved=JSON.parse(raw||'{}');
   for(let i=1;i<=10;i++){
     const n=saved?.[i];
     if(Number.isInteger(n)&&n>medals(i)&&n<=3)badges[i]=n
   }
 }catch{}
}
function syncBadges(){
 try{mergeBadges(localStorage.getItem(lvKey))}catch{}
}
syncBadges();
window.addEventListener('storage',e=>{
 if(e.key!==lvKey||!e.newValue)return;
 mergeBadges(e.newValue);
});
function win(msg){
 if(state==='won')return;
 state='won';wonTime=time;effect('win');say(msg);
 syncBadges();
 badges[activeId]=Math.max(medals(activeId),level+1);
 try{localStorage.setItem(lvKey,JSON.stringify(badges))}catch{}
 refresh()
}
function advance(){
 if(state!=='won')return;
 startLevel((level+1)%3)
}
function startLevel(n){
 dismissHelp();predict=trailHint=contactPoint=null;fanBurst=-2;
 game?.stop?.();cancelGesture();level=n;state='aim';time=0;wonTime=0;lastFrame='';pressed=over=null;
 if(activeId===1){game=windScene();power=1;reset(false)}
 else {game=island[activeId](level);refresh()}
 opening=help;
}
function leaveGame(){
  const destination='/games#island-'+(requestedGame||'');
  if(window.parent===window) location.replace(destination);
  else window.parent.location.replace(destination);
}
function enter(id){
 if (window.frameElement) window.parent.scrollTo(0, 0);
 activeId=id;
 gaming=true;$('game').hidden=false;
 document.body.classList.add('playing');document.title=pages[id-1][0]+' · 科小贝科学乐园';
 screenCanvas.setAttribute('aria-label',pages[id-1][0]+ '，'+pages[id-1][2]);
 startLevel(0);resize();prev=performance.now();render(0);frameId=requestAnimationFrame(loop)
}
function resize(){
 if(!gaming)return;
 cancelGesture();
 let W=innerWidth,L=innerHeight;
 isNarrow=W/L<1.04;
 H=isNarrow?clamp(Math.round(640*L/W),activeId===1?898:830,1460):360;
 let s=Math.min(W/640,L/H);
 $('stage').style.cssText='width:'+Math.floor(640*s)+'px;height:'+Math.floor(H*s)+'px';
 screenCanvas.height=2*H;c=ctx;c.setTransform(2,0,0,2,0,0);c.imageSmoothingEnabled=false;
 stageY=isNarrow?ir((H-360)/2-33):0;
 lastFrame='';refresh();if(instruction.open)render(0)
}
window.addEventListener('resize',resize);
document.addEventListener('fullscreenchange',resize);
function setupButtons(opts){
 const t=isNarrow?1.78:1, x0=isNarrow?265:409,y0=isNarrow?34:14,d=isNarrow?74:44;
 hot=[];
 const add=(id,label,x,y,w,h,action,extra={})=>hot.push({id,label,x,y,w,h,action,...extra});
 add('help','怎么玩',x0,y0,38*t,39*t,helpOn);
 add('book','返回科学乐园',x0+d,y0,38*t,39*t,()=>leaveGame());
 add('retry','重玩这一关',x0+d*2,y0,38*t,39*t,()=>{startLevel(level);effect('toggle')});
 add('sound',hasSound?'关闭音效':'开启音效',x0+d*3,y0,38*t,39*t,()=>{hasSound=!hasSound;effect('toggle');refresh()});
 if(document.fullscreenEnabled)add('full',document.fullscreenElement?'退出全屏':'进入全屏',x0+d*4,y0,38*t,39*t,async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('game').requestFullscreen()}catch{}});
 if(activeId===1){
 const group=isNarrow?[29,H-284,1.92]:[82,292,1],action=isNarrow?[140,H-151,2.2]:[395,291,1];
 const [x,y,s]=group;
 for(let i=0;i<3;i++)add('wind'+(i+1),['小风','中风','大风'][i],x+(63+i*76)*s,y+5*s,73*s,44*s,()=>choose(i+1),{sel:power===i+1,disabled:state==='fly'||state==='won'});
 add('go',state==='won'?(level===2?'再玩一次':'下一关'):state==='fly'?'飞行中':state==='miss'?'再试试':'放飞',action[0],action[1],164*action[2],55*action[2],fire,{disabled:state==='fly'});
 return {group,action}
 }
 let n=opts.length;
 function addOption(o,i,x,y,w,h){
  const [label,fn,sel=false,disabled=false]=o;
  add(state==='won'&&i===n-1?'next':'opt'+i,label,x,y,w,h,()=>{
    if(disabled)return;
    if(activeId!==7||state==='won')effect('toggle');
    else if(hasSound&&window.AudioContext){try{ac??=new AudioContext();if(ac.state==='suspended')ac.resume()}catch{}}
    fn();refresh()
  },{sel,disabled,main:i===n-1,option:true})
 }
 if(!isNarrow){
   let gap=8, w=Math.min(122,(590-148-(n-1)*gap)/Math.max(1,n-1)),start=ir((640-148-(w+gap)*(n-1))/2);
   opts.forEach((o,i)=>addOption(o,i,ir(start+i*(w+gap)),293,i===n-1?148:ir(w),52))
 }else{
   let mid=stageY+360+(H-stageY-360)/2;
   if(n>=5){
    let w=276,h=clamp(ir((H-stageY-405)/3),68,98);
    opts.forEach((o,i)=>addOption(o,i,i===n-1?148:38+(i%2)*288,ir(mid-(h+8)*1.5+Math.floor(i/2)*(h+8)),i===n-1?344:w,h))
   }else{
    let w=Math.min(248,(574-12*(n-2))/Math.max(n-1,1)),h=clamp(ir((H-stageY-405)/2),75,107);
    opts.forEach((o,i)=>addOption(o,i,i===n-1?140:ir(320-(w+12)*(n-1)/2+6+i*(w+12)),ir(mid+(i===n-1?(n>1?9:-h/2):-h-9)),i===n-1?360:w,h))
   }
 }
 return {}
}
let layout={};
function options(){
 if(activeId===1)return [];
 return state==='won'?[['返回乐园',()=>leaveGame()],[level===2?'再玩一次':'下一关',advance]]:game.buttons()
}
function refresh(current){
 if(!gaming)return;
 let opts=current||options();
 lastFrame=opts.map(o=>[o[0],!!o[2],!!o[3]].join(':')).join('/');
 layout=setupButtons(opts);
 const holder=$('controls'),names=hot.map(b=>b.id).join(',');
 if(holder.dataset.names!==names){
   holder.replaceChildren();holder.dataset.names=names;
   hot.forEach(b=>{
    const el=document.createElement('button');el.dataset.action=b.id;
    el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')over=b.id});
    el.addEventListener('pointerleave',()=>{over=null;pressed=null});
    el.addEventListener('pointerdown',()=>pressed=b.id);el.addEventListener('pointercancel',()=>pressed=null);
    el.addEventListener('click',()=>{pressed=null;if(instruction.open||!gaming||drag!==null)return;
      const target=hot.find(h=>h.id===b.id);
      if(target&&!target.disabled)target.action()
    });holder.append(el)
   })
 }
 hot.forEach((b,i)=>{
   const a=holder.children[i];
   a.style.cssText='left:'+b.x/6.4+'%;top:'+b.y*100/H+'%;width:'+b.w/6.4+'%;height:'+b.h*100/H+'%';
   a.ariaLabel=a.title=b.label;a.disabled=!!b.disabled;
   if(b.sel!==undefined&&!b.main)a.ariaPressed=b.sel?'true':'false'
 })
}
function cancelGesture(){
 if(drag!==null){const old=drag;drag=null;game?.cancel?.();if(screenCanvas.hasPointerCapture(old))screenCanvas.releasePointerCapture(old)}
 pressed=over=null
}
function scenePoint(e){
 const r=screenCanvas.getBoundingClientRect(), y0=activeId===1?(isNarrow?ir(.581*H)-250:0):stageY;
 return [(e.clientX-r.left)*640/r.width,(e.clientY-r.top)*H/r.height-y0]
}
screenCanvas.addEventListener('pointerdown',e=>{
 if(instruction.open||!gaming||!game||state==='won'||drag!==null||e.button!==0||!e.isPrimary)return;
 if(hasSound&&activeId===7&&window.AudioContext){try{ac??=new AudioContext();if(ac.state==='suspended')ac.resume()}catch{}}
 const p=scenePoint(e);if(activeId!==1&&(p[1]<0||p[1]>360))return;
 ripple(...p);
 drag=e.pointerId;screenCanvas.setPointerCapture(drag);game.down?.(...p);refresh()
});
screenCanvas.addEventListener('pointermove',e=>{if(e.pointerId===drag&&state!=='won')game?.move?.(...scenePoint(e))});
screenCanvas.addEventListener('pointerup',e=>{
 if(e.pointerId!==drag)return;
 drag=null;if(state!=='won')game?.up?.(...scenePoint(e));refresh()
});
for(let name of ['pointercancel','lostpointercapture'])screenCanvas.addEventListener(name,e=>{if(e.pointerId===drag)cancelGesture()});
window.addEventListener('pointerup',()=>pressed=null);
window.addEventListener('blur',cancelGesture);
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelGesture()});
document.addEventListener('keydown',e=>{
 if(!gaming||e.ctrlKey||e.altKey||e.metaKey||instruction.open)return;
 if(e.key==='?'||e.key==='F1'){e.preventDefault();helpOn();return}
 if(e.key==='Escape'&&!document.fullscreenElement){leaveGame();return}
 if(e.repeat)return;
 if(activeId===1){
  if(['1','2','3'].includes(e.key))choose(Number(e.key));
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();choose(clamp(power+(e.key==='ArrowLeft'?-1:1),1,3))}
  if(e.code==='Space'&&(!document.activeElement?.dataset.action||document.activeElement.dataset.action.startsWith('wind'))){e.preventDefault();fire()}
 }else{
  if(/^[1-5]$/.test(e.key))document.querySelector('[data-action="opt'+(Number(e.key)-1)+'"]')?.click();
  if(e.code==='Space'&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();let b=hot.at(-1);if(!b.disabled)b.action()}
 }
});

const scenes=[ [0,550],[603,1078],[1084,1619],[0,538],[543,1076],[1082,1619],[0,537],[543,1077],[1083,1619] ];
let cacheStage='',bg=null;
function cacheField(){
 const k=activeId+'/'+H;
 if(cacheStage===k)return;
 bg=document.createElement('canvas');bg.width=1280;bg.height=H*2;
 const g=bg.getContext('2d');g.scale(2,2);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 const n=activeId-2,image=pics['field'+Math.floor(n/3)],[a,b]=scenes[n],w=image.width;
 if(isNarrow&&pics.desk){
   const desk=pics.desk,hh=Math.max(H,1080);
   g.drawImage(desk,0,H-hh,640,hh);
 }else if(isNarrow){
   g.fillStyle='#263d3a';g.fillRect(0,0,640,H);
   g.save();g.globalAlpha=.65;g.filter='blur(10px)';
   g.drawImage(image,Math.floor(w*.28),a,Math.floor(w*.44),b-a,-24,-28,688,H+56);g.restore();
   g.fillStyle='#13273945';g.fillRect(0,0,640,H)
 }
 if(n===0){
   // Keep the base of the jars on the sunlit sill.
   g.drawImage(image,0,0,w,460,0,stageY,640,246);
   g.drawImage(image,0,460,w,89,0,stageY+246,640,114)
 }else g.drawImage(image,0,a,w,b-a,0,stageY,640,360);
 cacheStage=k
}
function ctrlButton(b){
 let {x,y,w,h,label,sel,main,disabled,id}=b;
 let S=h/52,hover=over===id&&!disabled,down=pressed===id&&!disabled;
 let tint=disabled?['#9a7654','#c4aa83','#e4c5a1','#664a36']:
 sel||id==='next'?['#0c604c','#23936f','#7ad9a0','#fffbd5']:
 main?['#af3726','#f55b35','#ffb463','#fffde1']:['#af592b','#ffdc94','#fff4cc','#652f24'];
 local(x,y+(down?3:hover?-2:0),S,()=>{
  let W=ir(w/S);
  tag(0,4,W,51,8,'#38272183');tag(0,0,W,51,8,'#542e25');tag(2,2,W-4,47,7,tint[0]);
  tag(3,2,W-6,42,6,tint[2]);tag(4,5,W-8,38,5,tint[1]);
  box(8,3,W-16,1,disabled?'#ebd2af':'#fff7c6');
  box(7,40,W-14,2,tint[0]);
  if(sel&&!disabled){box(W/2-6,0,12,2,'#fff09f');box(W/2-4,2,8,2,'#ffcf31');box(W/2-2,4,4,2,'#ffcf31')}
  const sz=clamp(Math.floor((W-13)/label.length),11,main?21:18);
  txt(label,W/2,23,sz,tint[3],!disabled&&(main||sel)?tint[0]:'',.5);
  if(main&&!disabled)glint(W-8,6,3)
 });
}
function render(dt){
 if(activeId===1){
   update();drawWind();
   c.save();if(isNarrow)c.translate(0,ir(.581*H)-250);cursorNote();c.restore();return
 }
 cacheField();c=ctx;c.drawImage(bg,0,0,640,H);
 if(isNarrow){
  let n=stageY;
  for(let y of [n-14,n+360]){
    box(0,y,640,14,'#542c20');box(0,y+2,640,9,'#c97738');box(0,y+2,640,2,'#ffe599');
    for(let i=0;i<8;i++){box(18+i*83,y+6,22+(i*27)%43,1,'#a85e2d');nail(i*87+15,y+7)}
  }
  if(H>=1090){
    const label=pages[activeId-1][1];
    local(320,n-37,1,()=>{
      tag(-104,-24,208,48,9,'#613321');tag(-101,-21,202,41,6,'#f6b15c');
      tag(-97,-18,194,35,5,'#814427');txt(label,0,0,24,'#ffebba');nail(-89,-1);nail(89,-1)
    })
  }
 }
 c.save();c.translate(0,stageY);c.beginPath();c.rect(0,0,640,360);c.clip();
 game.draw(time,dt);cursorNote();
 if(state==='won'&&!lowMotion){
   const f=time-wonTime;
   if(f<1.65)for(let i=0;i<33;i++){
    const u=f-(i%6)*.05;
    if(u<0)continue;
    const x=(i%2?50:590)+Math.sin(i*.71)*u*215,y=246-(126+i*17%260)*u+166*u*u;
    c.globalAlpha=clamp((1.65-f)*2.7,0,1);
    if(i%5===0)star(x,y,.92);else box(x,y,4,6,['#f84f37','#fed637','#27c99a','#ffe389'][i%4]);
   }
 }
 c.restore();
 let opts=options(),signature=opts.map(o=>[o[0],!!o[2],!!o[3]].join(':')).join('/');
 if(lastFrame!==signature)refresh(opts);
 headerUI();hint(isNarrow?ir(122+(stageY-198)*.56):26);
 for(let b of hot)if(b.option)ctrlButton(b)
}
let prev=0;
function loop(ms){
 if(!gaming)return;
 if(instruction.open){prev=ms;return}
 if(ms-prev>=15){let dt=clamp((ms-prev)/1000,0,.05);time+=dt;prev=ms;render(dt)}
 frameId=requestAnimationFrame(loop)
}

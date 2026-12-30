"use strict";
const games={},imgs={},$=k=>document.getElementById(k),PI=Math.PI,TAU=2*PI,clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),dist=(x,y,a,b)=>Math.hypot(x-a,y-b);
const stage=$('scene'),c=stage.getContext('2d'),sheet=$('tips');

let current=0,level=0,won=false,game=null,elapsed=0,wontime=0,af=0,last=0,pointer=null,audioCtx=null,muted=false;
let selected, stars=0;
const requested=new URLSearchParams(location.search).get('game');
const storagePrefix='guoke.museum.v1.';
function saved(){
 try { stars|=Number(localStorage.getItem(storagePrefix+selected.id))&7; } catch {}
 return stars;
}
function showStars(){
 const value=saved();
 $('stars').innerHTML=[0,1,2].map(i=>badge(value&(1<<i),true)).join('');
 $('stars').setAttribute('aria-label','第 '+(level+1)+' 关，已完成 '+[1,2,4].filter(x=>value&x).length+' 关');
}
function record(){
 stars=saved()|(1<<level);
 try {localStorage.setItem(storagePrefix+selected.id,String(stars))} catch {}
 showStars();
}
function leave(){window.parent.location.replace('/games#museum-'+selected.id)}
function paint(fill,stroke,width){if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function rr(x,y,w,h,r,f,s=null,n=2){c.beginPath();c.roundRect(x,y,w,h,Math.max(0,r));paint(f,s,n)}
function oval(x,y,a,b,f,s=null,n=2){c.beginPath();c.ellipse(x,y,Math.abs(a),Math.abs(b),0,0,TAU);paint(f,s,n)}
function line(points,col,width=3){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.lineJoin=c.lineCap='round';paint(null,col,width)}
function txt(str,x,y,size=22,col='#fff',weight=700){c.fillStyle=col;c.font=weight+' '+size+'px "Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,y)}
function art(name,x,y,w,h,a=0){if(!imgs[name])return;c.save();c.translate(x,y);if(a)c.rotate(a);c.drawImage(imgs[name],-w/2,-h/2,w,h);c.restore()}
function halo(x,y,r){c.save();c.shadowColor='#28424299';c.shadowBlur=5;c.globalAlpha*=.75+.23*Math.sin(4*elapsed);oval(x,y,r+3*Math.sin(4*elapsed),r+3*Math.sin(4*elapsed),null,'#fffdea',3.5);c.restore()}
function unlock(){if(!muted)try{audioCtx??=new AudioContext();if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{})}catch{}}
function tone(hz=540,seconds=.12,type='sine',gain=.06,endHz=hz){
 if(muted||!audioCtx)return;
 const a=audioCtx,t=a.currentTime,o=a.createOscillator(),v=a.createGain();o.type=type;
 o.frequency.setValueAtTime(Math.max(1,hz),t);o.frequency.exponentialRampToValueAtTime(Math.max(1,endHz),t+seconds);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(gain,t+.009);v.gain.exponentialRampToValueAtTime(.0001,t+seconds);
 o.connect(v).connect(a.destination);o.start(t);o.stop(t+seconds+.01)
}
function stopAudio(){const a=audioCtx;audioCtx=null;if(a)a.close().catch(()=>{})}
function symbol(name){let d={back:'M13 4 5 12l8 8M5 12h16',reset:'M4 5v6h6M4 11a8 8 0 1 1 2.2 7',sound:'M3 9h4l5-5v16l-5-5H3z M16 9q3 3 0 6M19 5q6 7 0 14',mute:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6'}[name];return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="'+d+'"/></svg>'}
function badge(on=true,bg=false){return '<svg width="25" height="25" viewBox="0 0 26 26" aria-hidden="true"><path fill="'+(on?'#ffbe2f':bg?'#ffffff44':'#e4dece')+'" stroke="'+(on?'#f5872a':bg?'#fff':'#d4cdbd')+'" stroke-width="1.3" stroke-linejoin="round" d="M13 1.8 16.7 9l8 1.1-5.8 5.6 1.4 8-7.3-3.8-7.3 3.8 1.4-8-5.8-5.6 8-1.1Z"/></svg>'}

function win(){
 if(won)return;
 won=true;wontime=elapsed;record();
 tone(420,.31,'sine',.08,1250);
 $('reward').hidden=false;
 $('next').textContent=level===2?'返回乐园':'下一关 →';
}
function stopDrag(){if(pointer!=null){game?.cancel?.();if(stage.hasPointerCapture(pointer))stage.releasePointerCapture(pointer);pointer=null}}
function fresh(L){
 stopDrag();stopAudio();level=L;won=false;elapsed=0;last=0;$('reward').hidden=true;showStars();game=games[current](L)
}
function frame(now){
 if(!game)return;
 if(!sheet.open&&!document.hidden){
   const dt=last?clamp((now-last)/1000,0,.05):0;
   last=now;elapsed+=dt;
   c.setTransform(stage.width/960,0,0,stage.height/540,0,0);
   c.drawImage(imgs['cover'+current],0,0,960,540);
   c.save();game.draw(elapsed,dt);c.restore();
   const d=elapsed-wontime;
   if(won&&d<1.55){c.save();c.globalAlpha=Math.min(1,(1.55-d)*3);for(let k=0;k<62;k++){
     const x=k%2?45:915,v=.3+Math.abs(Math.sin(k))*1.2;
     c.save();c.translate(x+(k%2?1:-1)*v*d*390,425-(430+k%7*55)*d+460*d*d);c.rotate(k+d*9);rr(-4,-9,8,16,2,['#f25541','#fcdb54','#fcf5db','#12c498','#53a5ff'][k%5]);c.restore()
   }c.restore()}
 }else last=0;
 af=requestAnimationFrame(frame)
}
$('turn').onclick=()=>{stopDrag();$('play').classList.toggle('rotated')};
function input(fn,e){
 const b=stage.getBoundingClientRect(),rx=(e.clientX-b.left)/b.width,ry=(e.clientY-b.top)/b.height;
 const turned=$('play').classList.contains('rotated')&&matchMedia('(max-aspect-ratio: 10/14)').matches;
 game[fn]?.((turned?ry:rx)*960,(turned?1-rx:ry)*540)
}
stage.onpointerdown=e=>{if(pointer!==null||sheet.open||!game||won||e.button!==0||!e.isPrimary)return;pointer=e.pointerId;stage.setPointerCapture(pointer);unlock();input('down',e)};
stage.onpointermove=e=>{if(!won&&e.pointerId===pointer)input('move',e)};
stage.onpointerup=e=>{if(e.pointerId!==pointer)return;pointer=null;if(!won)input('up',e)};
stage.onpointercancel=stage.onlostpointercapture=e=>{if(e.pointerId===pointer)stopDrag()};
stage.oncontextmenu=e=>e.preventDefault();
for(let e of ['blur','resize'])window.addEventListener(e,stopDrag);
document.addEventListener('visibilitychange',()=>{stopDrag();last=0});

$('next').onclick=()=>{if(won){if(level<2)fresh(level+1);else leave()}};
$('back').onclick=leave;
$('reset').onclick=$('again').onclick=()=>fresh(level);
$('help').onclick=()=>{
 stopDrag();stopAudio();
 $('where').textContent='第 '+(level+1)+' 关';
 $('gTitle').textContent=selected.title;
 $('info').textContent=game.help;
 sheet.showModal()
};
$('continue').onclick=$('close').onclick=()=>sheet.close();
sheet.onclose=()=>{last=0;stage.focus({preventScroll:true})};
sheet.onclick=e=>{
 if(e.target!==sheet)return;
 const {left,right,top,bottom}=sheet.getBoundingClientRect();
 if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)sheet.close()
};
$('sound').onclick=()=>{
 muted=!muted;
 $('sound').innerHTML=symbol(muted?'mute':'sound');
 $('sound').setAttribute('aria-label',muted?'开启音效':'关闭音效');
 if(muted)stopAudio();else{unlock();tone()}
};
window.addEventListener('keydown',e=>{
 if(game&&!sheet.open&&!e.repeat){
   if(e.key==='Escape')leave();
   if(e.key==='?'||e.key==='h')$('help').click()
 }
});
window.addEventListener('storage',()=>{if(game)showStars()});
async function image(name){
 const img=new Image();
 img.src=name+'.webp';
 await img.decode();
 return img;
}
async function load(){
 const response=await fetch('games.json');
 if(!response.ok)throw Error('游戏目录未就绪');
 selected=(await response.json()).find(it=>it.id===requested);
 if(!selected){window.parent.location.replace('/games');return}
 const id=selected.number;
 const [background]=await Promise.all([
   image('scene-'+selected.id),
   import('./'+selected.module+'.js'),
   ...selected.extra.map(async file=>{imgs[file]=await image(file)})
 ]);
 if(!games[id])throw Error('游戏未就绪');
 imgs['cover'+id]=imgs['bg'+id]=background;
 for(const k of ['back','reset','sound'])$(k).innerHTML=symbol(k);
 $('again').innerHTML=symbol('reset');
 $('play').style.setProperty('--backdrop','url("'+background.src+'")');
 stage.setAttribute('aria-label',selected.title+'，按问号查看帮助');
 document.title=selected.title+' · 科小贝科学乐园';
 if(window.frameElement)window.parent.scrollTo(0,0);
 current=id;
 $('play').hidden=false;
 fresh(0);frame(0);
 $('load').hidden=true;
}
load().catch(()=>{
 $('load').querySelector('span').textContent='游戏加载失败';
 $('retry').hidden=false;
 $('retry').onclick=()=>location.reload()
});

// A drag can suppress the browser's next synthetic click. Handle just the two
// reward buttons on a deliberate single-finger tap and cancel its extra click.
for (const button of [$('next'), $('again')]) {
 let contact;
 button.addEventListener('touchstart', event => {
   contact = event.touches.length === 1 ? event.touches[0] : null;
 }, {passive:true});
 button.addEventListener('touchcancel', () => {contact=null});
 button.addEventListener('touchend', event => {
   const start = contact, end = event.changedTouches[0];
   contact = null;
   if (!start || !end || event.touches.length || !event.cancelable || start.identifier !== end.identifier) return;
   event.preventDefault();
   if (won && Math.hypot(start.clientX-end.clientX, start.clientY-end.clientY) <= 16 &&
       button.contains(document.elementFromPoint(end.clientX,end.clientY))) button.click();
 }, {passive:false});
}

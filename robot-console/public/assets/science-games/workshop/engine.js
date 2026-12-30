'use strict';
const $=id=>document.getElementById(id), games={}, textures={},stage=$('stage'),c=stage.getContext('2d',{alpha:false});
let selected;
const requested = new URLSearchParams(location.search).get('game');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(x,y,a,b)=>Math.hypot(x-a,y-b);
let game,current=0,level=0,won=false,time=0,prev=0,raf=0,particles=[],lastActive=0,winAt=0,pointer=null,rotated=false,muted=false,ac=null;
let marks={},background;
const storeKey='guoke.workshop.v1.';
function art(key,x,y,w,h,angle=0,flip=false,opacity=1){
 const t=textures[key];if(!t)return;
 c.save();c.translate(x,y);if(angle)c.rotate(angle);if(flip)c.scale(-1,1);c.globalAlpha*=clamp(opacity,0,1);c.drawImage(t,-w/2,-h/2,w,h);c.restore()
}
function shadow(x,y,rx,ry,alpha=.28){
 c.save();c.translate(x,y);c.scale(Math.max(.01,rx),Math.max(.01,ry));let g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(46,22,10,'+alpha+')');g.addColorStop(1,'rgba(46,22,10,0)');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function fillStroke(f,s,w){if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
function rr(x,y,w,h,r,f,s=null,lw=2){c.beginPath();c.roundRect(x,y,w,h,Math.max(0,r));fillStroke(f,s,lw)}
function oval(x,y,rx,ry,f,s=null,lw=2){c.beginPath();c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),0,0,Math.PI*2);fillStroke(f,s,lw)}
function line(x,y,a,b,col,w=3){c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.stroke()}
function grad(x,y,a,b,...colors){let g=c.createLinearGradient(x,y,a,b);colors.forEach((v,i)=>g.addColorStop(i/Math.max(1,colors.length-1),v));return g}
function label(str,x,y,size=22,col='#583724'){c.save();c.fillStyle=col;c.font='700 '+size+'px "Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,y+1);c.restore()}
function btn(str,x,y,w=140,h=56,selected=false){
 c.save();let a=x-w/2,b=y-h/2;
 shadow(x,y+h/2,w*.55,11,.4);
 rr(a,b+4,w,h,h*.43,selected?'#145c4e':'#995323');
 rr(a,b,w,h,h*.43,grad(0,b,0,b+h,...selected?['#5fc09a','#247b65']:['#fffef4','#ffe5ad']),selected?'#26715a':'#be8351',2);
 rr(a+4,b+4,w-8,h-9,h*.36,null,selected?'#adf1cf75':'#fff8de',1.5);
 label(str,x,y,Math.min(23,h*.44,(w-15)/str.length),selected?'#fff':'#674329');c.restore()
}
function tip(s){if(!won&&$('tip').textContent!==s)$('tip').textContent=s}
function ring(x,y,r=30,x2=x,y2=y){
 if(won||pointer!==null||time-lastActive<2.55)return;
 let p=((time-lastActive-2.55)%3.65)/2.35;if(p>1)return;
 let q=clamp((p-.23)*1.85,0,1);q=q*q*(3-2*q);
 c.save();c.globalAlpha*=clamp(Math.min(p*8,(1-p)*5),0,1);
 let xx=x+q*(x2-x),yy=y+q*(y2-y);
 if(dist(x,y,x2,y2)>20){c.setLineDash([6,11]);line(x,y,x2,y2,'#fffbe4cf',4);c.setLineDash([])}
 oval(xx,yy,r*(.77+p*.4),r*(.77+p*.4),'#fff5b933','#fffde4',2);
 c.translate(xx,yy+2*Math.sin(p*16));c.rotate(-.37);c.shadowColor='#48211175';c.shadowBlur=6;c.shadowOffsetY=3;
 c.fillStyle='#fff9e8';c.strokeStyle='#996231';c.lineWidth=1.8;
 let hand=new Path2D('M-5 19V2C-5 -5 4 -5 4 2V14Q10 10 13 16Q19 13 21 19Q30 16 29 26L26 40Q24 46 17 46H5Q-2 46 -6 40L-17 26C-21 19 -13 14 -8 21L-5 25Z');c.fill(hand);c.shadowBlur=0;c.stroke(hand);c.restore()
}
function burst(x,y,col='#ffdf68',n=12){
 for(let i=0;i<Math.min(n,48);i++){let a=Math.random()*Math.PI*2,v=45+Math.random()*133;particles.push({x,y,vx:v*Math.sin(a),vy:v*Math.cos(a)-67,life:.52+Math.random()*.45,size:3+Math.random()*5,col:i%3?col:'#fffbd5'})}
 if(particles.length>165)particles.splice(0,particles.length-165)
}
function effects(dt){
 c.save();
 particles=particles.filter(p=>{
  p.life-=dt;if(p.life<=0)return false;
  p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=260*dt;
  c.save();c.globalAlpha=clamp(p.life*2.6,0,1);c.translate(p.x,p.y);c.rotate(5*p.life);c.scale(p.size,p.size);
  c.fillStyle=p.col;c.fill(new Path2D('M0 -1Q.14 -.12 1 0Q.16 .14 0 1Q-.16 .14 -1 0Q-.14 -.14 0 -1'));c.restore();return true
 });c.restore()
}
function unlock(){
 try{if(!muted){ac??=new AudioContext();if(ac.state==='suspended')ac.resume().catch(()=>{})}}catch{}
}
function sound(k){
 if(!ac||muted)return;
 let [f,to,d,v]=({tap:[360,270,.09,.047],soft:[450,255,.16,.035],click:[600,190,.045,.045],spin:[160,480,.32,.022],pop:[460,1130,.115,.045],drop:[760,285,.19,.05],spark:[1450,2110,.16,.03],chirp:[1130,1980,.18,.025],whoosh:[250,110,.31,.018]})[k]||[540,210,.09,.04];
 let t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type=k==='spin'?'triangle':'sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d+.02)
}
const icon=(d,filled=false)=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(filled?'currentColor':'none')+'" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'"/></svg>';
const paths={home:'M2 11L12 3 22 11M5 10V21H10V15H14V21H19V10',restart:'M4 4V10H10M4 10A8.4 8.4 0 1 1 6 18',next:'M4 12H20M13 5L20 12 13 19',again:'M4 4V10H10M4 10A8.4 8.4 0 1 1 6 18',full:'M8 4H4V8M16 4H20V8M4 16V20H8M16 20H20V16',exit:'M4 8H8V4M20 8H16V4M4 16H8V20M20 16H16V20',audio:'M3 9V15H7L12 19V5L7 9H3M16 9Q19 12 16 15M19 6Q25 12 19 18',muted:'M3 9V15H7L12 19V5L7 9H3M16 10L21 15M16 15L21 10'};
function star(lit,size=23){
 return '<svg viewBox="0 0 24 24" width="'+size+'" height="'+size+'" aria-hidden="true"><path stroke-width="1.6" stroke-linejoin="round" stroke="'+(lit?'#b5641c':'#c6b497')+'" fill="'+(lit?'#ffbc2c':'#eddfc9')+'" d="M12 2l3.25 6.4 7.1 1.1-5.1 5 1.1 7-6.35-3.3-6.35 3.3 1.1-7-5.1-5 7.1-1.1Z"/></svg>'
}
function saved(id){let v=marks[id]||0;try{v|=Number(localStorage.getItem(storeKey+selected.id))&7}catch{}return marks[id]=v}
function win(message){
 if(won)return;
 tip(message||'成功啦！');won=true;winAt=time;marks[current]=saved(current)|(1<<level);
 try{localStorage.setItem(storeKey+selected.id,String(marks[current]))}catch{}
 sound('spark');$('tip').classList.add('won');burst(225,192,'#ffd044',25);burst(740,192,'#ffe36b',25);
 levelsUI()
}
function levelsUI(){
 for(let i=0;i<3;i++){let el=$('levels').children[i];el.classList.toggle('active',level===i);el.setAttribute('aria-current',level===i?'step':'false');el.innerHTML=star(saved(current)&(1<<i))}
}
function roomSize(){
 let w=innerWidth,h=innerHeight;rotated=w<h;
 let scale=Math.min((rotated?h:w)/960,(rotated?w:h)/540);
 $('room').style.cssText='width:'+960*scale+'px;height:'+540*scale+'px;transform:translate(-50%,-50%) rotate('+(rotated?90:0)+'deg)';
}
function release(){
 if(pointer!==null){game?.cancel?.();pointer=null}
}
function step(ms){
 if(!current)return;
 if(ms-prev>=14){
 let dt=Math.min(.05,(ms-prev)/1000);prev=ms;time+=dt;
 c.drawImage(background,0,0,960,540);c.save();game.draw(time,dt);c.restore();effects(dt);
 if(won&&time-winAt>1.1)$('result').hidden=false;
 }
 raf=requestAnimationFrame(step)
}
function openGame(id,L=0){
 cancelAnimationFrame(raf);release();if(c.reset)c.reset();else stage.width=1536;c.setTransform(1.6,0,0,1.6,0,0);c.imageSmoothingQuality="medium";particles=[];won=false;time=0;lastActive=0;

 current=id;level=L;
 $('result').hidden=true;$('tip').classList.remove('won');tip('');
 $('play').hidden=false;
 roomSize();document.title=selected.title+' · 科小贝科学乐园';stage.setAttribute('aria-label',selected.title);
 $('name').querySelector('b').textContent=selected.title;levelsUI();
 $('next').innerHTML=(L===2?'回乐园':'下一关')+icon(paths.next);
 game=games[id](L);prev=performance.now()-16;step(performance.now())
}
function leave(){
 const back='/games#workshop-'+selected.id;
 window.parent.location.replace(back);
}
function coords(e){
 const a=stage.getBoundingClientRect();
 return rotated?[(e.clientY-a.top)*960/a.height,(a.right-e.clientX)*540/a.width]:[(e.clientX-a.left)*960/a.width,(e.clientY-a.top)*540/a.height]
}
function setup(){
 c.setTransform(stage.width/960,0,0,stage.height/540,0,0);c.imageSmoothingQuality='medium';
 for(let i=0;i<3;i++){let b=document.createElement('button');b.className='lv';b.ariaLabel='第'+(i+1)+'关';b.title=b.ariaLabel;b.onclick=()=>openGame(current,i);$('levels').append(b)}
 const tool=(id,k,title)=>{let b=$(id);b.innerHTML=icon(paths[k]);b.ariaLabel=b.title=title};
 tool('home','home','返回科学乐园');tool('restart','restart','再玩本关');
 $('again').innerHTML=icon(paths.again)+'再玩';
 const audio=()=>tool('audio',muted?'muted':'audio',muted?'打开音效':'关闭音效');
 const full=()=>tool('full',document.fullscreenElement?'exit':'full',document.fullscreenElement?'退出全屏':'全屏');
 audio();full();$('full').hidden=!document.fullscreenEnabled;
 $('home').onclick=()=>leave();$('restart').onclick=$('again').onclick=()=>openGame(current,level);
 $('audio').onclick=()=>{muted=!muted;audio();if(!muted){unlock();sound('pop')}};
 $('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('play').requestFullscreen()}catch{}};
 $('next').onclick=()=>{if(won)level<2?openGame(current,level+1):leave()};
 stage.onpointerdown=e=>{
  if(pointer!==null||e.button!==0||!current)return;
  e.preventDefault();pointer=e.pointerId;stage.setPointerCapture(pointer);lastActive=time;game.down?.(...coords(e))
 };
 stage.onpointermove=e=>{
   if(!game||!current)return;
   let p=coords(e);
   if(pointer===e.pointerId){lastActive=time;game.move?.(...p)}
   else if(pointer===null&&e.pointerType==='mouse')stage.style.cursor=game.focus?.(...p)?'pointer':'default'
 };
 stage.onpointerup=e=>{if(pointer!==e.pointerId)return;pointer=null;lastActive=time;game.up?.(...coords(e))};
 stage.onpointercancel=stage.onlostpointercapture=e=>{if(pointer===e.pointerId)release()};
 document.addEventListener('pointerdown',unlock,{capture:true});
 window.addEventListener('blur',release);
 window.addEventListener('resize',()=>{if(current){release();roomSize()}});
 document.addEventListener('fullscreenchange',full);
 window.addEventListener('storage',()=>{ if(current)levelsUI() });
 window.addEventListener('keydown',e=>{
  if(!current||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
  if(e.key==='Escape'&&!document.fullscreenElement)leave();
  if(e.key.toLowerCase()==='r')openGame(current,level);
  if(/^[123]$/.test(e.key))openGame(current,Number(e.key)-1);
  if(e.key==='ArrowRight'&&won)$('next').click()
 })
}

// Each page loads only its own scene, transparent props and interaction module.
async function imageFile(url) {
 const img = new Image();
 img.src = url;
 await img.decode();
 return img;
}
async function boot() {
 const response = await fetch('games.json');
 if(!response.ok) throw Error('缺少游戏目录');
 selected = (await response.json()).find(g=>g.id===requested);
 if(!selected){window.parent.location.replace('/games');return}
 const [scene,sheet] = await Promise.all([
  imageFile(selected.id+'-bg.webp'),
  imageFile(selected.id+'-art.webp'),
  import('./'+selected.module+'.js')
 ]);
 if(!games[selected.number] || sheet.width !== sheet.height*selected.sprites.length)throw Error('素材未就绪');
 selected.sprites.forEach((name,i)=>{
  const part=document.createElement('canvas');
  part.width=part.height=sheet.height;
  part.getContext('2d').drawImage(sheet,-i*sheet.height,0);
  textures[name]=part;
 });
 background=scene;
 if(window.frameElement)window.parent.scrollTo(0,0);
 setup();
 openGame(selected.number);
 $('loader').hidden=true;
}
boot().catch(()=>{
 $('loader').querySelector('span').textContent='游戏加载失败';
 $('retry').hidden=false;
 $('retry').onclick=()=>location.reload()
});

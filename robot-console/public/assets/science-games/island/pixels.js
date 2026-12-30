const screenCanvas=$('screen'),ctx=screenCanvas.getContext('2d',{alpha:false});
let c=ctx;
const ir=Math.round,pi=Math.PI,clamp=(a,b,d)=>Math.max(b,Math.min(a,d));
function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(ir(x),ir(y),ir(w),ir(h))}
function disc(x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(ir(x),ir(y),rx,ry,0,0,pi*2);c.fill()}
function path(points,col,width=1){
 c.strokeStyle=col;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.beginPath();
 points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()
}
function local(x,y,s,fn){c.save();c.translate(ir(x),ir(y));c.scale(s,s);fn();c.restore()}
function tag(x,y,w,h,r,col){
 box(x+r,y,w-2*r,h,col);box(x,y+r,w,h-2*r,col);
 for(let i=0;i<r;i++){let a=Math.ceil(r-Math.sqrt(r*r-(r-i-.4)**2));box(x+a,y+i,w-2*a,1,col);box(x+a,y+h-i-1,w-2*a,1,col)}
}
function txt(str,x,y,size,col,outline='',weight=.3){
 c.font=size+'px fp';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
 if(outline){c.strokeStyle=outline;c.lineWidth=3.3;c.strokeText(str,x,y+1);c.strokeText(str,x,y)}
 c.fillStyle=col;c.fillText(str,x,y);if(weight)c.fillText(str,x+weight,y)
}
function bitmap(rows,p,x,y,s){
 rows.forEach((row,j)=>[...row].forEach((k,i)=>{if(p[k]){
   let x0=Math.round(2*(x+i*s)),y0=Math.round(2*(y+j*s));
   c.fillStyle=p[k];c.fillRect(x0/2,y0/2,(Math.round(2*(x+(i+1)*s))-x0)/2,(Math.round(2*(y+(j+1)*s))-y0)/2)
  }}))
}
const littleStar=['.....aa.....','....abba....','....abca....','aaaabbcaaaaa','abbbbcccccca','.abccccccda.','..abcccdda..','..accccdda..','..accddcda..','.abcdaadcca.','.ada....ada.','.aa......aa.'];
function star(x,y,s,lit=true){
 bitmap(littleStar,lit?{a:'#883e22',b:'#fffbb0',c:'#ffcf30',d:'#ff9325'}:{a:'#f7c784',b:'#703928',c:'#774331',d:'#4e2a24'},x-6*s,y-6*s,s)
}
function glint(x,y,s,col='#fffdaa'){
 box(x-1,y-s,2,s*2+1,col);box(x-s,y-1,2*s+1,2,col);box(x-2,y-2,4,4,col);box(x,y-1,1,3,'#fff')
}
const icons={
 help:['....xxxxxxx....','...xxxxxxxxx...','..xxx.....xxx..','..xxx.....xxx..','.........xxxx..','........xxxx...','......xxxxx....','......xxx......','......xxx......','...............','......xxx......','......xxx......','...............'],
 book:['......xx.......','..xxxx..xxxxx..','.xx..xxx...xxx.','.x....x.....xx.','.x....x..xx.xx.','.x.xx.x.....xx.','.x....x..xx.xx.','.x.xx.x.....xx.','.x....x.....xx.','.x....x.....xx.','.xxxx.x.xxxxxx.','....xxxxxx.....','......xx.......'],
 retry:['.....xxxxx.....','...xxxxxxxxx...','..xxx.....xxx..','.xxx.......xxx.','.xx.........xx.','xxx.........xx.','xx..........xx.','xxx......xxxxxx','.xx.......xxxx.','.xxx.......xx..','..xxx..........','...xxxxxxxx....','.....xxxxx.....'],
 full:['xxxxxx...xxxxxx','xxxxxx...xxxxxx','xx...........xx','xx...........xx','xx...........xx','...............','...............','...............','xx...........xx','xx...........xx','xx...........xx','xxxxxx...xxxxxx','xxxxxx...xxxxxx'],
 exit:['....xx...xx....','....xx...xx....','....xx...xx....','xxxxxx...xxxxxx','xxxxxx...xxxxxx','...............','...............','...............','xxxxxx...xxxxxx','xxxxxx...xxxxxx','....xx...xx....','....xx...xx....','....xx...xx....'],
 muted:['......x........','.....xx........','....xxx........','...xxxx..xx..xx','xxxxxxx...xxxx.','xxxxxxx....xx..','xxxxxxx...xxxx.','xxxxxxx..xx..xx','xxxxxxx........','...xxxx........','....xxx........','.....xx........','......x........'],
 sound:['......x....x...','.....xx.....x..','....xxx..x..xx.','...xxxx...x..x.','xxxxxxx...xx..x','xxxxxxx....x..x','xxxxxxx....x..x','xxxxxxx....x..x','xxxxxxx...xx..x','...xxxx...x..x.','....xxx..x..xx.','.....xx.....x..','......x....x...'],
 plane:['..............x','............xxx','.........xxxxxx','......xxxxxx.xx','...xxxxxx...xx.','xxxxxx....xxxx.','.xxxx...xxxxx..','....x.xxxxxxx..','....xxxxxxxx...','....xx..xxxx...','....xx...xxx...','....x.....x....','..........x....'],
 next:['.......xx......','........xx.....','.........xx....','..........xx...','...........xx..','xxxxxxxxxxxxxx.','xxxxxxxxxxxxxxx','xxxxxxxxxxxxxx.','...........xx..','..........xx...','.........xx....','........xx.....','.......xx......']
}
function icon(kind,x,y,sz,col){bitmap(icons[kind],{x:col},x-7.5*sz,y-6.5*sz,sz)}
function nail(x,y){box(x-2,y-2,4,5,'#6d3326');box(x-2,y-1,4,3,'#ba7440');box(x-1,y-2,2,2,'#ffe9a7')}
function timber(x,y,w,h){
 tag(x,y+3,w,h,7,'#40312ab3');tag(x,y,w,h,7,'#512a25');tag(x+2,y+2,w-4,h-5,6,'#985038');tag(x+3,y+2,w-6,h-8,5,'#f6b456');
 tag(x+4,y+4,w-8,h-11,4,'#ce7739');box(x+6,y+3,w-12,1,'#ffdd8c');
 for(let i=0;i<Math.floor(w/5);i++){
 const xx=x+6+(i*43)%(w-28),yy=y+6+(i*47)%(h-15);
 box(xx,yy,6+i%12,1,i%2?'#eb9040':'#bc6133'); if(i%4===1)box(xx-3,yy+1,5,1,'#bc6133')
 }
 for(let a of [x+7,x+w-7])for(let b of [y+8,y+h-12])nail(a,b)
}
function flower(x,y,s){
 local(x,y,s,()=>{bitmap(['......eee......','.....ewwwe.....','..eeeewwweeee..','.ewwwwvwvwwwwe.','.ewwwvyyyvwwwe.','..evvyhhyyvve..','..ewvyhyyyvwe..','.ewwwvyyyvwwwe.','.ewwwwvvvwwwwe.','..eeewwwweeee..','.....evwve.....','.bb...ege..bbb.','.bllb..g.bbllb.','..bllb.g.bllb..','...bblbgbbbb...','......bg.......'],{e:'#854325',w:'#fffee7',v:'#efc38b',y:'#ffa317',h:'#fff797',g:'#47633c',b:'#235233',l:'#98ce39'},-7,-7,1)})
}
function windMark(x,y,n,col){
 for(let j=0;j<n;j++){
 let dy=y+4*j-(n-1)*2,dx=x+5-(j%2)*3;
 box(x-8+(j%3)*2,dy,dx-(x-8+(j%3)*2),2,col);box(dx,dy-2,2,3,col);box(dx-3,dy-3,4,1,col)
 }
}
const atlas=[[8,4,618,620],[642,1,606,622],[30,630,565,611],[648,643,591,579]];
function sprite(id,x,y,w,h=w){c.drawImage(pics.sprite,...atlas[id],ir(x-w/2),ir(y-h/2),ir(w),ir(h))}
const levels=[{goal:467,margin:34},{goal:390,margin:28},{goal:551,margin:27}];
let level=0,power=1,state='aim',tick=0,time=0,oldPos=null,trail=[],startAt=0,seedX=141,seedY=132;
let isNarrow=false,H=360,over=null,pressed=null,hot=[],hasSound=true,help='',flightSec=2.38,frameId=0,stoppedAt=0;
const lowMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
let ac=null;
function effect(kind){
 if(!hasSound||!window.AudioContext)return;
 try{
 ac??=new AudioContext();if(ac.state==='suspended')ac.resume();
 const t=ac.currentTime;
 function pop(a,b,d,wait,amp=.055){
 let o=ac.createOscillator(),v=ac.createGain();o.type='sine';o.frequency.setValueAtTime(a,t+wait);o.frequency.exponentialRampToValueAtTime(b,t+wait+d);
 v.gain.setValueAtTime(.0001,t+wait);v.gain.exponentialRampToValueAtTime(amp,t+wait+.012);v.gain.exponentialRampToValueAtTime(.0001,t+wait+d);
 o.connect(v).connect(ac.destination);o.start(t+wait);o.stop(t+wait+d+.03);
 }
 if(kind==='fly'){
 let buf=ac.createBuffer(1,ac.sampleRate*1.25,ac.sampleRate),d=buf.getChannelData(0);
 for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.sin(i/d.length*pi);
 let f=ac.createBiquadFilter(),g=ac.createGain(),n=ac.createBufferSource();n.buffer=buf;f.type='lowpass';f.frequency.setValueAtTime(1100,t);f.frequency.exponentialRampToValueAtTime(260,t+1.25);g.gain.value=.16;n.connect(f).connect(g).connect(ac.destination);n.start();pop(440,1250,.2,0,.03)
 } else if(kind==='win'){pop(1340,2450,.19,0,.045);pop(1780,2550,.16,.15,.03);pop(2200,1560,.20,.32,.04)}
 else if(kind==='land'){pop(400,145,.28,0)}
 else pop(390+power*80,790+power*140,.11,0)
 }catch{}
}
function say(s){help=s;$('message').textContent=s}
function reset(all=true){
 if(all){level=0;power=1}
 state='aim';oldPos=null;trail=[];seedX=141;seedY=132;
 say(['让小伞兵飞到星星旗下！','这次，旗子离得更近啦！','最后一站，在远处！'][level]);refresh()
}
function choose(n){
 if(state==='fly'||state==='won')return;
 power=n;effect('toggle');if(state==='miss'){state='aim';say('试试这阵风吧！')}
 refresh()
}
function fire(){
 if(state==='fly')return;
 if(state==='won'){advance();return}
 if(state==='miss'){state='aim';say('换一档风力，再飞一次吧！');refresh();return}
 trail=[];startAt=time;state='fly';effect('fly');say(['','小风，轻轻吹！','中风，呼呼吹！','大风，飞得远！'][power]);refresh()
}
function flight(t){
 // Terminal horizontal speed follows air speed. Linear drag and gravity; time of flight is held constant.
 const dt=t*flightSec,k=2.7;
 const run=dt-(1-Math.exp(-k*dt))/k;
 const total=flightSec-(1-Math.exp(-k*flightSec))/k;
 const X=141+([0,249,326,410][power])*run/total;
 const Y=132+93*(run/total)-34*Math.sin(pi*t)+2.3*Math.sin(4*pi*t);
 return [X,Y]
}
function update(){
 if(state!=='fly')return;
 let t=clamp((time-startAt)/flightSec,0,1);[seedX,seedY]=flight(t);
 if(t<1)return;
 const delta=seedX-levels[level].goal;
 startAt=time;oldPos=seedX;
 if(Math.abs(delta)<=levels[level].margin){
   win(['送到啦！小种子发芽了！','风小一点，落得更近！','三站都到啦！风大，飞得远！'][level])
 }else{
   state='miss';effect('land');say(delta<0?'差一点！换更大的风试试。':'飞过啦！换更小的风试试。')
 }
 refresh()
}
function headerUI(){
 local(isNarrow?16:13,isNarrow?27:12,isNarrow?1.52:1,()=>{
 tag(9,33,124,30,4,'#4c3026');tag(11,34,120,26,3,'#a65c32');tag(13,35,116,23,3,'#864429');
 txt('第 '+(level+1)+' 关',41,50,13,'#fff3c5');
 for(let j=0;j<3;j++)star(73+j*21,49,1.22,j<level||j===level&&state==='won');
 timber(0,0,157,41);
 txt(pages[activeId-1][0],84,19,Math.min(22,Math.floor(126/pages[activeId-1][0].length)),'#fff5d2','#743322',.65);
 flower(11,30,1.05)
 });
 for(let b of hot){
 if(!['book','retry','sound','full','help'].includes(b.id))continue;
 let down=b.id===pressed, hover=b.id===over;
 local(b.x,b.y+(down?3:hover?-1:0),b.w/38,()=>{
 tag(0,3,38,37,9,'#573d2c55');tag(0,0,38,38,9,'#63382a');tag(2,2,34,34,7,'#ba6632');tag(2,2,34,31,7,'#efae52');tag(3,2,32,29,6,'#fffcda');tag(4,5,30,26,5,hover?'#fff3b7':'#ffe6a6');box(9,5,19,1,'#fff6c8');
 let k=b.id==='sound'&&!hasSound?'muted':b.id==='full'&&document.fullscreenElement?'exit':b.id;
 icon(k,19,17,k==='help'?1.65:1.35,k==='help'?'#147465':'#713d29')
 })
 }
}
function panel(){
 local(...layout.group,()=>{
 timber(0,0,303,54);txt('风力',34,26,17,'#fff4c9','#783a24');
 tag(58,5,237,41,6,'#794029');
 for(let i=1;i<=3;i++){
 let id='wind'+i,sel=power===i, active=over===id&&state!=='fly'&&state!=='won';
 local(62+(i-1)*76,7+(pressed===id?2:active&&!sel?-1:0),1,()=>{
 tag(0,0,73,37,5,sel?'#48301b':'#6c3324');
 tag(1,1,71,34,4,sel?'#196759':'#ba7545');tag(1,1,71,31,4,sel?'#2cb28a':'#fff7d6');tag(2,4,69,27,3,sel?'#19876f':active?'#ffefab':'#ffe2a3');
 box(5,2,62,2,sel?'#7fecaf':'#ffffec');box(4,29,65,2,sel?'#0e7463':'#f5be69')
 let ink=sel?'#fffada':'#7e4325';windMark(17,17,i,ink);txt(['','小风','中风','大风'][i],46,17,16,ink,'',.55)
 if(sel){box(32,-6,10,2,'#ffe674');box(34,-4,6,2,'#ffcf4c');box(36,-2,2,2,'#ffce4c')}
 })
 }
 });
 let button=hot.find(o=>o.id==='go'),flying=state==='fly',win=state==='won',down=pressed==='go';
 let [x,y,s]=layout.action;
 local(x,y+(down?3:over==='go'?-1:0),s,()=>{
 tag(0,4,164,54,10,'#38272179');tag(0,0,164,55,10,'#552921');tag(2,2,160,50,8,'#ae4327');tag(3,2,158,47,7,'#ffad41');
 tag(4,3,156,44,7,'#fff09b');tag(5,5,154,40,6,'#903423');tag(6,6,152,37,5,win?'#85f4b4':flying?'#e8bb7a':'#ffb563');
 tag(6,9,152,35,6,win?'#219c6e':flying?'#ac6d43':over==='go'?'#ff733b':'#fa6038');
 box(11,38,142,5,win?'#178061':flying?'#9d5734':'#dc4329');box(16,10,28,2,'#ffe798');box(48,10,5,2,'#ffe79c');
 let n=button.label.length,ix=n===2?48:n===3?38:29;
 let ik=win?'next':state==='miss'?'retry':'plane';
 icon(ik,ix,26,1.58,'#89381f');icon(ik,ix,24,1.58,'#fffeed');
 txt(button.label,100,25,n===4?20:22,'#fffde4',win?'#13634c':'#a9391d',.62);
 if(!flying)glint(153,8,lowMotion?4:4+ir(Math.sin(time*4)),'#fffabe')
 })
}
function hint(y){
 // 详细目标收在问号，竖屏保留蓝鸟，横屏在操作后显示反馈。
 if(!isNarrow&&state==='aim'&&help===opening)return;
 let s=isNarrow?Math.min(2.08,553/(help.length*14+85)):Math.min(1,218/(help.length*14+85));
 local(isNarrow?320:293,y,s,()=>{
 let w=help.length*14+27,x=-w/2+16;
 tag(x-1,2,w+2,31,7,'#25526155');tag(x,0,w,31,7,'#584130');tag(x+1,1,w-2,29,6,'#fffef1');tag(x+2,25,w-4,4,1,'#ffe5aa');
 for(let i=0;i<8;i++){box(x-6+i,12-i/2,1,3+i,'#584130');if(i>1)box(x-6+i,13-i/2,2,1+i,'#fffef1')}
 txt(help,16,15.8,14,'#483429','',.24);
 sprite(3,x-27,15+(lowMotion?0:2*Math.sin(time*3)),40,39)
 })
}
function shadows(x,y,w){disc(x,y,w,4,'#58761e66');disc(x,y,w*.66,2.6,'#4f622363')}
function landscape(t,still=false,extra=0){
 const vertical=extra>0;
 const lift=vertical?Math.max(73,Math.min(233,(H-810)*.4)):0;
 function sceneY(v){return v-lift*clamp((225-v)/93,0,1)-(vertical?12:0)}
 if(!vertical)c.drawImage(pics.wind,0,0,640,360);
 // Stream, light, pollen and distant birds have independent low-frequency cycles.
 for(let j=0;j<17;j++){
 let x=vertical?240+(j*27)%72:203+(j*37)%130, y=277+(j*13)%(vertical?72:36), a=(Math.sin(j*33+t*2.6)+1)*.5;
 if(a>.2){c.globalAlpha=a*.9;box(x,y,3+5*a,1,'#fffee6');if(a>.95)glint(x+2,y,3,'#eaffff');c.globalAlpha=1}
 }
 for(let j=0;j<4;j++){
  let x=(380+j*19+t*5)%740-40,y=73-(vertical?lift*.7:0)+Math.sin(j*10+t*.45)*6+j%2*7,v=1.5*Math.sin(t*4+j);
  if(x<20||x>595)continue;
  path([[x-4,y-v],[x-2,y-.5],[x,y+1],[x+2,y-.5],[x+4,y-v]],'#4187a9',.9)
 }
 for(let j=0;j<21;j++){
 let x=(j*53+t*(2+j%4))%642,y=123+Math.sin(t+j)*5+(j*37)%125;
 if(j%5===0)glint(x,y,2,'#fff7a7');else box(x,y,j%2?1.5:2.4,1.5,'#fff6bdbb')
 }
 for(let j=0;j<5;j++){
 let x= (30+j*133+t*15)%715-28,y=20+(t*(5+j)+j*48)%215;
 local(x,y,1,()=>{let d=Math.sin(t*2+j)>0?1:-1;box(-3,d,4,2,'#499751');box(-1,0,5,2,'#8bc346');box(2,-d,2,1,'#e7ea6e')})
 }
 const aim=levels[level].goal;
 shadows(aim,253,38);
 c.save();c.beginPath();c.ellipse(aim,253,levels[level].margin,6,0,0,pi*2);c.lineWidth=2.1;c.strokeStyle='#ffffbf';c.setLineDash([7,3]);c.lineDashOffset=-t*10;c.stroke();c.restore();
 if(vertical)sprite(2,aim+13,200,95,105);else sprite(2,aim+10,218,62,69);
 if(state!=='won'){
 let j=ir(Math.sin(3.5*t)*2),z=aim-1;
 for(let n=0;n<5;n++){box(z-8+n*2,(vertical?134:174)+j+n*2,18-4*n,3,'#924320');if(n<4)box(z-6+n*2,(vertical?134:174)+j+n*2,14-n*4,2,'#ffda3b')}
 glint(aim-18,204+ir(Math.sin(t*3)*3),3);glint(aim+36,226,2)
 }
 if(vertical){c.save();c.translate(7,249);c.scale(1.54,1.54);c.translate(0,-249)}
 shadows(52,248,31);
 sprite(1,53,210,76,80);
 if((state==='fly'||time-fanBurst<.6)&&!lowMotion)fanMotion(t);
 for(let j=0;j<3;j++){
 const a=(t*(.52+.25*power)+j*.39)%1;
 c.globalAlpha=Math.sin(pi*a)*.82;
 let x=82+a*(43+power*11),y=198-j*11-a*20;
 path([[x,y],[x+8,y-1],[x+16,y-4],[x+21,y-8],[x+22,y-12],[x+20,y-14],[x+17,y-14],[x+16,y-12]],'#f9fff4',1.5);
 c.globalAlpha=1
 }
 if(vertical){
   c.restore();
   for(let j=0;j<3;j++){
    const v=(t*(.54+power*.19)+j*.34)%1;
    c.globalAlpha=.85*Math.sin(pi*v);
    let x=100+v*46,y=135-(lift+8)*v;
    path([[x,y],[x+7,y-14],[x+9,y-24],[x+6,y-29],[x+2,y-28]],'#ffffff',2);
    c.globalAlpha=1
   }
 }
 if(!still)windOverlay(vertical,sceneY(132));
 if(oldPos!==null&&state!=='won'){
  let last=oldPos;
  for(let j=1;j<=12;j++){let [x,y]=flight(j/13);box(141+(x-141)*(last-141)/([0,249,326,410][power]),sceneY(y)+8,2,2,'#ffffffbb')}
  disc(last,252,12,3,'#86432996');box(last-1,240,3,12,'#7c4730');tag(last-7,235,15,9,2,'#90533c');tag(last-6,236,13,6,2,'#ffeeb1')
 }
 let elapsed=Math.max(0,time-startAt);
 let x=seedX,y=seedY, scale=1;
 if(state==='aim'){x=141+2*Math.cos(t*1.5);y=132+4*Math.sin(t*2.3)}
 if(state==='fly'){
  let progress=elapsed/flightSec;
  for(let j=1;j<=9;j++){if(progress-j*.023<0)continue;
  let [a,b]=flight(progress-j*.023);b=sceneY(b);
  c.globalAlpha=1-j*.09;if(j%3===1)glint(a-4,b+4*Math.sin(j),2.5);else box(a-4,b+2*Math.cos(j),3,2,'#fffced');c.globalAlpha=1}
  scale=1-.32*progress; y+=Math.sin(progress*5*pi)*1.2;
 }
 if(state==='miss'||state==='won'){
  scale=.68;y=225-5*Math.max(0,1-elapsed*2.8)*Math.abs(Math.sin(elapsed*10));
  if(state==='won'){
   // Ground contact triggers the seed-to-sprout sequence.
   if(elapsed>.28){scale=.68*clamp(1-(elapsed-.28)*3,0,1);y=249-34*scale}
   let growth=clamp((elapsed-.46)*2.5,0,1);
   if(growth>0)flower(x-8,252-25*growth,growth*3.1)
   for(let i=0;i<29;i++){
     let u=elapsed-(i%6)*.045,v=(i*.44+1)*41,dy=60+i*11%115;
     if(u>0&&u<1.55){let xx=x+Math.sin(v)*u*99,yy=240-dy*u+87*u*u;
     c.globalAlpha=clamp((1.55-u)*2,0,1);
     if(i%5===0)star(xx,yy,.85);else box(xx,yy,3,4,['#ffd446','#f55b36','#3cceaf','#fff8c3'][i%4]);
     c.globalAlpha=1}
   }
  }
 }
 if(vertical){y=sceneY(y);scale*=1.68}
 if(scale>0){shadows(x,249,15*scale);sprite(0,x,y,75*scale,76*scale)}
 if(state==='aim'){glint(x-42*scale,y-10,3);glint(x+37*scale,y+8,2)}
}
function fanMotion(t){
 local(65,203,1,()=>{
 c.scale(.77,1);disc(0,0,24,26,'#134954');
 for(let j=0;j<4;j++){
  c.save();c.rotate(t*(3+power*3)+j*pi/2);
  c.fillStyle='#3f9f86';c.beginPath();c.moveTo(-3,0);c.bezierCurveTo(-15,-14,-14,-20,-5,-23);c.bezierCurveTo(9,-26,15,-19,3,-2);c.fill();
  c.fillStyle='#9cdab0';c.beginPath();c.moveTo(1,0);c.bezierCurveTo(-9,-12,-11,-21,-2,-23);c.bezierCurveTo(7,-25,13,-19,3,-4);c.fill();
  c.restore()
 }
 for(let i=0;i<8;i++){
  c.save();c.rotate(i*pi/4);box(-1,-26,2,24,'#103747');box(0,-25,.8,22,'#438f8e');c.restore()
 }
 disc(0,0,8,8,'#793e1c');disc(0,-1,7,7,'#db8213');disc(-1,-2,6,6,'#ffca18');box(-5,-5,4,2,'#fff5af')
 });
}
function portrait(t){
 const hh=Math.max(H,1100);
 const groundY=ir(.581*H),offset=groundY-250;
 c.drawImage(pics.vertical,0,ir(groundY-hh*.581),640,hh);
 c.save();c.translate(0,offset);landscape(t,false,1);c.restore();
 headerUI();hint(Math.min(188,ir(H*.164)));
}
function drawWind(){
 c=ctx;
 const t=lowMotion?1.58:time;
 if(isNarrow){
  portrait(t)
 }else{landscape(t);headerUI();hint(36)}
 panel()
}

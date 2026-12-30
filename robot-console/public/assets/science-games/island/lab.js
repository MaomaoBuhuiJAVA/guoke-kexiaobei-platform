// 05—07 共用的前景绘制。所有动画按同步的实验时钟更新。
(()=>{
const amber='#ffd15b',ink='#683d32',snow='#fffee6',ocean='#126b97';
function poly(pts,fill,edge,w=1){
 c.beginPath();pts.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
 c.fillStyle=fill;c.fill();if(edge){c.lineJoin='round';c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
}
function marker(x,y,label,active=false,w=78){
 const h=21;
 local(x,y,1,()=>{
  tag(-w/2,-10,w,h,5,'#503124');
  tag(-w/2+1,-9,w-2,h-3,4,active?'#8effcc':'#fffcc6');
  tag(-w/2+2,-7,w-4,h-6,3,active?'#167869':'#ffe6a6');
  txt(label,0,0,13,active?'#fffede':ink);
 });
}
function point(x,y,t){
 const q=ir(y+(lowMotion?0:2*Math.sin(t*4)));
 poly([[x-9,q],[x+9,q],[x,q+10]],amber,'#823c20',1.7);
 box(x-6,q+1,12,1,'#fff292')
}
function planks(x,y,w,h){
 local(x,y,1,()=>{
  tag(0,0,w,h,3,'#573430');
  tag(2,2,w-4,h-4,2,'#935536');
  for(let i=2;i<w-6;i+=13){
   let ww=Math.min(11,w-i-2);
   box(i,2,ww,h-4,(i%2?'#b56737':'#cb773c'));box(i,2,2,h-6,'#eba151');
   box(i+ww-2,3,2,h-5,'#86402a');box(i+4,4+(i*7)%Math.max(5,h-18),1,9,'#894328');
   box(i+5,4+(i*3)%Math.max(5,h-13),2,6,'#e58b45')
  }
 })
}
function band(x,y,w){
 box(x,y,w,8,'#533b38');box(x+1,y+1,w-2,5,'#665769');box(x+1,y+1,w-2,2,'#b5a7a1');
 for(let j=5;j<w;j+=18){box(x+j,y+3,3,3,'#41303c');box(x+j,y+2,2,2,'#ffdda2')}
}

// 05 冰块的夏天。两个玻璃盒始终同时开始；改变外套时一并换回两块等大的冰。
island[5]=function(L){
 let coat=L===0?[0,0]:L===1?[0,1]:[1,1],goal=[1,0,1][L],run=0,busy=false,done=false,drag=-1,hoverX=0,hoverY=0;
 const titles=['给右盒穿外套，转动太阳！','外套换到左边，再试试！','让右盒的冰剩得更多！'];
 const centers=[193,447];
 let scrub=null;
 say(titles[L]);
 function dress(n){
  if(done||busy)return;
  coat=n===0?[L===2?2:1,L===2?1:0]:[L===2?1:0,L===2?2:1];run=0;
  say('转动太阳，看看谁化得慢。')
 }
 function start(){
  if(done||busy)return;
  busy=true;run=0;say('同样的时间过去了……');
 }
 function cube(x,y,s,t){
  local(x,y,s,()=>{
   poly([[-44,-28],[-45,-83],[-10,-102],[42,-89],[44,-21],[7,-2]],'#328ad4','#e6ffff',3);
   poly([[-44,-81],[6,-65],[8,-3],[-42,-22]],'#86ddff');
   poly([[7,-65],[43,-86],[43,-21],[7,-4]],'#4298ed');
   poly([[-44,-83],[-10,-102],[42,-89],[6,-66]],'#b4efff');
   poly([[-32,-83],[-9,-97],[29,-87],[5,-74]],'#75ccff');
   poly([[-32,-83],[-10,-93],[-4,-86],[19,-83],[7,-78],[-13,-75]],'#e0ffff');
   poly([[-44,-81],[-37,-72],[-36,-51],[-19,-45],[-23,-35],[-28,-32],[-41,-24]],'#d0faff');
   poly([[-36,-72],[-10,-66],[3,-67],[1,-44],[-16,-55],[-16,-48],[-29,-58]],'#53bafb');
   poly([[-19,-17],[3,-39],[6,-11]],'#3cacf4');
   poly([[8,-43],[21,-78],[38,-85],[31,-61],[25,-58],[22,-45]],'#77d8ff');
   poly([[16,-20],[38,-49],[44,-50],[41,-23],[13,-6]],'#2c77d1');
   path([[-43,-82],[6,-66],[43,-87]],'#e2ffff',4);
   path([[-40,-84],[-11,-101],[28,-92]],'#fff',3);
   path([[6,-66],[7,-12]],'#b0f6ff',2);box(-40,-76,3,15,'#fff');box(-31,-66,6,4,'#fff');box(10,-62,3,19,'#fff');
   for(const [xx,yy] of [[-14,-37],[-28,-32],[32,-69],[26,-35],[-19,-69]])box(xx,yy,3,3,'#caf9ff');
   glint(8,-66,4+ir(Math.sin(t*3)*2),'#ebffff');glint(-25,-94,3,'#fff');
  })
 }
 function jacket(y,layers){
  const sz=layers===1?11:15, top=y-sz*2-3;
  tag(-96,top-2,192,y-top+9,10,'#82381d');
  tag(-94,top,188,y-top+5,8,'#bc4b15');
  tag(-91,top,182,y-top+3,6,'#f7821a');
  for(let k=0;k<2;k++)for(let j=-83;j<91;j+=12){
    const h=top+sz*k+1;
    path([[j-5,h],[j,h+sz-3],[j+5,h]],'#c45012',4);
    path([[j-5,h],[j-1,h+sz-5]],'#ffad30',3);
    path([[j+3,h+1],[j+1,h+sz-6]],'#ffce54',2)
  }
  for(let j=-91;j<91;j+=7)tag(j,top-2,6,7,2,j%2?'#ffc23a':'#ffdc67');
  box(-86,top,14,2,'#fff5aa');box(-92,top+5,3,sz,'#ffb741')
 }
 function tub(i,t){
  const x=centers[i],a=coat[i],remain=1-run*[.953,.624,.155][a],melt=1-remain;
  local(x,248,1,()=>{
   disc(8,-1,105,12,'#5d273b59');disc(0,-4,87,11,'#64305f55');
   const back=[[-90,-58],[-76,-98],[-70,-102],[70,-102],[76,-98],[90,-58]];
   poly(back,'#c4f1fd5c','#357a96',6);path(back,'#e7ffff',4);
   tag(-90,-60,180,63,9,'#176e95');
   tag(-87,-59,174,58,8,'#97cfe4');tag(-84,-59,168,54,6,'#97b6c8');
   poly([[-83,-58],[-78,-82],[78,-82],[83,-58],[83,-2],[-83,-2]],'#c6e6ec');
   const water=ir(31*melt);
   if(melt>.001){
    disc(0,-23-water*.32,31+melt*53,12+14*melt,'#5ecdf1');
    disc(-9,-25-water*.32,24+melt*38,10+13*melt,'#2ca6dd');
    for(let k=0;k<4;k++)box((k%2?1:-1)*(24+melt*21)+4*Math.sin(t*5+k),-17-water*.36-k*6,8,2,'#cffcff');
   }
   disc(1,-25,43*Math.cbrt(remain),9,'#2849a754');
   cube(0,-19-water*.36,Math.cbrt(remain),t);
   if(water>0){
    tag(-84,-water-5,168,water,Math.min(6,water>>1),'#4cc8ecc2');box(-81,-water-5,162,2,'#bbf9f9');
    for(let j=0;j<5;j++)box(-69+j*31,-water,14,2,'#e6ffff')
   }
   const sides=[[-89,-59],[-87,-6],[-82,1],[82,1],[87,-6],[89,-59]];
   path(sides,'#327ca9',3);path([[-88,-61],[-85,-6],[-80,-1],[80,-1],[85,-6],[88,-61]],'#defaff',3);
   poly([[-83,-58],[83,-58],[83,-4],[-83,-4]],'#d5faff34');
   path([[-89,-61],[-79,-56],[79,-56],[89,-61]],'#439fcf',5);
   path([[-89,-62],[-79,-57],[79,-57],[89,-62]],'#f0ffff',3);
   for(let k=0;k<4;k++)box(-78,-47+k*10,10,2,'#fff');
   poly([[60,-52],[73,-52],[44,-6],[33,-6]],'#fff7ef57');
   box(-83,-53,3,22,'#fff');box(76,-51,3,13,'#fff');
   glint(-72,-101,3,'#fff');
   if(a)jacket(0,a);
   const label=(i?'右':'左')+' · '+['无套',L===2?'薄套':'有套','厚套'][a];
   marker(0,23,label,a===(L===2?2:1),94)
  })
 }
 return{
  buttons(){return [[L===2?'左加厚':'左穿套',()=>dress(0),coat[0]>coat[1],busy],[L===2?'右加厚':'右穿套',()=>dress(1),coat[1]>coat[0],busy],[busy?'时间快进':'转太阳',start,false,busy]]},
  down(x,y){if(busy||done)return;if(Math.hypot(x-320,y-125)<54){scrub={x,run,moved:false};return}
   if(y>119&&y<287&&Math.abs(x-320)>23&&Math.abs(x-320)<232){drag=+(x>320);hoverX=x;hoverY=y}
  },
  move(x,y){
   if(scrub){
    const d=x-scrub.x;
    if(Math.abs(d)>5)scrub.moved=true;
    if(scrub.moved)run=clamp(scrub.run+d/144,0,.999);
   }else{hoverX=x;hoverY=y}
  },cancel(){drag=-1;if(scrub)run=scrub.run;scrub=null},
  up(x,y){
   if(scrub){if(!scrub.moved)start();else if(run>.05){busy=true;say('观察融化的快慢。')}scrub=null;return}
   if(drag<0)return;drag=-1;if(y>85&&y<290)dress(+(x>320))},
  draw(t,dt){
   if(busy){
    run=Math.min(1,run+dt/1.56);
    if(run===1){busy=false;
     if(coat[goal]>coat[1-goal]){done=true;win(['外套减慢了冰块融化！','换到左边，左边化得慢！','厚外套里的冰剩得更多！'][L])}
     else say(coat[0]===coat[1]?'一样大！给右盒穿外套。':L===2?'试试给右盒换厚外套。':goal?'换到右边，再看看吧！':'换到左边，再看看吧！')
    }
   }
   const u=lowMotion?0:t;
   tub(0,u);tub(1,u);
   local(320,125,1,()=>{
    for(let j=0;j<12;j++){
     c.save();c.rotate(j*pi/6);box(-2,-36,5,9,ink);box(-1,-35,3,7,amber);c.restore()
    }
    disc(0,1,27,27,'#a94922');disc(0,-1,25,25,'#ffae27');disc(0,-2,22,22,'#fff4ae');
    for(let i=0;i<12;i++)box(Math.sin(i*pi/6)*18-1,Math.cos(i*pi/6)*18-3,2,2,'#a3522b');
    c.save();c.rotate(run*1.5*pi);box(-2,-16,4,17,'#b94925');c.restore();
    disc(0,-1,4,4,'#743625');disc(0,-2,2,2,'#ee7934')
   });
   if(!done&&!busy&&drag<0){
    if(coat[goal]>coat[1-goal])point(320,75,u);
    else if(L!==2||run===1)point(centers[goal],94,u);
   }
   if(scrub){
    path([[320,163],[465,163]],'#82431c',6);path([[320,163],[320+144*run,163]],'#ffdd7a',4);
    disc(320+144*run,163,6,6,'#fff9b7');
   }
   if(drag>=0)local(hoverX,hoverY,.54,()=>jacket(0,L===2?2:1))
  }
 }
};


// 06 小水渠修理队。每段以重力下坡为通水条件，断口和倒坡分别演示漏水与积水。
island[6]=function(L){
 let repaired=false,height=0,fork=0,fill=[0,0],busy=false,done=false,p=0,drag=null;
 const levels=[113,168,222],directions=['点缺口，补上竹槽！','调节支架，让水往低处流。','换个方向，浇满两桶！'];
 function change(n){
  if(busy||done)return;
  if(L===0)repaired=true;
  if(L===1)height=n;
  if(L===2)fork=n;
  p=0;say('打开水闸，试一试！')
 }
 const fault=()=>L===0&&!repaired?'gap':L===1&&height!==1?'hill':'';
 function pour(){
  if(busy||done)return;
  if(L===2&&fill[fork]){say(fork?'近桶满了，换远桶。':'远桶满了，换近桶。');return}
  p=0;busy=true;say('水往哪里流呢？')
 }
 say(directions[L]);
 function route(){
  if(!L)return [[134,140],[245,157],[359,177],[471,194]];
  if(L===1)return [[134,140],[306,levels[height]],[471,193]];
  return [[134,140],[280,154],fork?[360,218]:[493,174]]
 }
 function bamboo(a,b,ghost=false){
  const dx=b[0]-a[0],dy=b[1]-a[1],len=ir(Math.hypot(dx,dy));
  local(...a,1,()=>{
   c.rotate(Math.atan2(dy,dx));
   if(ghost){c.setLineDash([6,4]);c.lineWidth=2;c.strokeStyle='#fff';c.fillStyle='#264430aa';c.fillRect(0,-8,len,28);c.strokeRect(0,-8,len,28);return}
   tag(-3,-10,len+8,32,5,'#523c26');tag(-2,-8,len+6,27,5,'#a97134');box(1,-7,len,2,'#fff1ad');
   box(2,-4,len,9,'#ba7325');box(3,-1,len,6,'#e8ac48');
   disc(len,6,7,15,'#724b21');disc(len,6,5,13,'#ffd677');disc(len+1,6,4,10,'#754619');
   tag(-2,4,len+2,15,3,'#4b7324');box(0,4,len,3,'#ffda74');box(0,7,len,4,'#a8c434');box(3,11,len-5,3,'#789f25');
   for(let i=11;i<len;i+=28)box(i,12,Math.min(8,len-i),2,'#a6b52a');
   for(let x of [5,ir(len*.7),len-6]){box(x,4,4,16,'#405124');box(x-1,4,2,14,'#a6bf46');box(x,4,4,3,'#e6bd5a')}
  })
 }
 function tower(){
  local(24,84,1,()=>{
   disc(55,175,59,9,'#2922314d');
   path([[18,165],[78,73]],ink,11);path([[18,165],[78,73]],'#ad5a31',7);
   path([[78,165],[18,73]],ink,11);path([[78,165],[18,73]],'#e08a45',7);
   planks(8,54,17,122);planks(67,54,17,122);
   planks(-3,0,98,73);band(-4,13,100);band(-4,56,100);
   disc(46,1,49,7,'#633526');disc(46,0,46,5,'#e3984d');disc(46,0,41,3,'#5fd1fc');
   const open=busy||p>0;
   tag(65,26,42,17,2,'#5d3b2d');box(68,28,37,10,'#cc792f');box(68,28,36,3,'#ffc16b');
   box(99,29,14,13,'#4e3f33');box(102,27,9,13,'#d48a37');box(103,30,4,8,'#ffd264');
   disc(53,36,19,19,'#73341c');disc(53,35,17,17,'#ed5332');disc(53,35,13,13,'#a52b24');
   local(53,35,1,()=>{c.rotate(open?pi/4:0);box(-15,-2,30,4,'#f26a3a');box(-2,-15,4,30,'#f26a3a')});
   disc(53,34,6,6,'#ffdd63');disc(52,33,3,3,'#fff6b1')
  })
 }
 function barrel(x,y,n,idx,t){
  local(x,y,n,()=>{
   disc(4,57,60,10,'#44212070');planks(-52,0,104,56);
   band(-54,11,108);band(-54,40,108);
   disc(0,0,54,12,'#623522');disc(0,-1,54,10,'#ffc579');disc(0,0,47,9,'#653421');
   if(fill[idx]>0) {
    const amount=fill[idx];disc(0,5-amount*5,21+25*amount,4+amount*4,'#198fcb');
    disc(0,4-amount*6,17+27*amount,3+amount*3,'#4fdffc');
    box(-22,1-amount*4,23,2,'#b7ffff');glint(23,ir(2*Math.sin(t*6)),3,snow)
   }
   if(L===2)marker(0,28,idx?'近桶':'远桶',fill[idx]>=1,56);
   else flower(0,27,1.45);
   if(fill[idx]>=1)star(36,22,1.5)
  })
 }
 function stream(pts,frac,t){
  if(frac<=0)return;
  const out=[pts[0]],u=clamp(frac,0,1)*(pts.length-1);
  for(let j=1;j<pts.length&&j-1<u;j++){
   const a=pts[j-1],b=pts[j],d=Math.min(1,u-j+1);
   out.push([a[0]+(b[0]-a[0])*d,a[1]+(b[1]-a[1])*d])
  }
  path(out,'#1667ae',10);path(out,'#37c4ff',7);path(out.map(([x,y])=>[x,y-2]),'#c5ffff',2);
  for(let j=1;j<out.length;j++){
   let a=out[j-1],b=out[j],span=Math.hypot(b[0]-a[0],b[1]-a[1]);
   for(let i=(t*120)%36;i<span;i+=36){
    let f=i/span;box(a[0]+(b[0]-a[0])*f-1,a[1]+(b[1]-a[1])*f,4,2,'#fff')
   }
  }
 }
 return{
  buttons(){
   const opts=L===0?[['补中段',()=>change(0),repaired,busy]]:L===1?['高支架','中支架','低支架'].map((v,i)=>[v,()=>change(i),height===i,busy]):['远桶','近桶'].map((v,i)=>[v,()=>change(i),fork===i,busy]);
   return [...opts,[busy?'送水中':'开水闸',pour,false,busy]]
  },
  down(x,y){
   if(busy||done)return;
   if(x<126&&y>78&&y<179){pour();return}
   if(!L&&x>225&&x<378&&y>120&&y<211)change(0);
   if(!L&&x>135&&x<292&&y>=211&&y<=290&&!repaired)drag={piece:true,x,y};
   if(L===1&&x>236&&x<377&&y>80&&y<287)drag={y,origin:height};
   if(L===2&&x>221&&y>100&&y<287){
     if(x<=329)drag={branch:true,x,y,ox:x,oy:y};else change(x>453?0:+(y>194))
   }
  },
  move(x,y){if(drag&&(drag.branch||drag.piece)){drag.x=x;drag.y=y;return}if(drag&&Math.abs(y-drag.y)>6){const n=clamp(drag.origin+ir((y-drag.y)/55),0,2);if(n!==height)change(n)}},
  up(x,y){
    if(drag?.branch)change(Math.hypot(x-drag.ox,y-drag.oy)<12?1-fork:+(x<461&&y>190));
    else if(drag?.piece){if(x>210&&x<408&&y<228&&y>105)change(0)}
    else if(drag&&Math.abs(y-drag.y)<=6)change((drag.origin+1)%3);
    drag=null
   },cancel(){drag=null},
  draw(t,dt){
   const bad=fault(),u=lowMotion?0:t,pts=route(),destination=L===2?(fork?[398,244,.74]:[543,216,.95]):[520,230,1];
   if(busy){
    p=Math.min(1,p+dt/1.72);
    if(!bad)fill[fork]=clamp((p-.65)/.35,0,1);
    if(p===1){
     busy=false;
     if(bad)say(bad==='gap'?'水漏了，补上中间的竹槽。':height===0?'中间太高，降一点。':'中间太低，水积住了！');
     else if(L===2&&(!fill[0]||!fill[1]))say(fork?'近桶满了，给远桶送水！':'远桶满了，给近桶送水！');
     else{done=true;win(['没有缺口，水流通啦！','一路向下，水就到啦！','两条水渠都通啦！'][L])}
    }
   }
   tower();
   const posts=L===2?[[280,154],[493,174],[360,218]]:pts.slice(1);
   for(let [x,y] of posts){disc(x,263,22,4,'#38242266');planks(x-10,y+9,20,253-y);planks(x-17,y+19,34,14);disc(x,y+26,3,3,'#5c3633');box(x-1,y+24,2,2,amber)}
   if(L===2){bamboo(pts[1],[493,174]);bamboo(pts[1],[360,218]);bamboo(pts[0],pts[1]);barrel(543,216,.95,0,u);barrel(398,244,.74,1,u)}
   else{
    for(let j=pts.length-1;j>0;j--)bamboo(pts[j-1],pts[j],bad==='gap'&&j===2);
    barrel(...destination,0,u)
   }
   if(L===0&&!repaired){
    const ax=drag?.piece?drag.x:188,ay=drag?.piece?drag.y:254;
    bamboo([ax-55,ay-12],[ax+55,ay+7]);point(304,133,u)
   }
   if(drag?.branch){c.save();c.setLineDash([4,5]);path([[280,129],[drag.x,drag.y]],snow,3);c.restore()}
   if(L===1){marker(306,levels[height]+43,['高','中','低'][height],true,42);if(!busy&&!done)point(306,levels[height]-28,u)}
   if(L===2){
    local(280,129,1,()=>{
     box(-4,10,8,13,'#773722');box(-2,10,3,13,'#ec7336');
     disc(0,0,15,15,ink);disc(0,0,13,13,'#eb6336');c.rotate(fork?.73:.1);
     poly([[-7,-3],[1,-3],[1,-8],[10,0],[1,8],[1,3],[-7,3]],snow)
    });
    if(!done&&!busy){const other=fill[fork]>0;const near=other?!fork:fork;point(near?398:543,near?211:183,u)}
   }
   if(p>0){
    if(bad==='hill'){
     const stop=height===0?pts[0]:pts[1];
     stream([[132,125],...pts.slice(0,height===0?1:2)],p*2,u);
     if(p>.5){let r=(p-.5)*2;disc(stop[0]+(height?0:11),stop[1]-3,29*r,6*r,'#4ccfff');box(stop[0]-3,stop[1]-6,18,2,snow)}
    }else{
     const end=bad?[268,263]:destination,routePts=bad?pts.slice(0,2):pts,edge=routePts.at(-1);
     stream([[132,125],...routePts],p/.49,u);
     if(p>.49){
      const arc=[edge,...[.25,.5,.75,1].map(k=>[edge[0]+(end[0]-edge[0])*k,edge[1]+(end[1]-edge[1])*k*k])];
      if(bad&&p>.65)disc(end[0],end[1],35*(p-.65)*3,6,'#50bdeb');
      stream(arc,(p-.49)/.16,u);
      if(p>.65)for(let j=0;j<6;j++){
       const f=(u*2+j*.39)%1;box(end[0]+Math.sin(j*3.5)*23*f,end[1]-f*(1-f)*56,3,4,'#c3ffff')
      }
     }
    }
   }
  }
 }
};


// 07 会说话的尺子。固定材料和夹紧条件，音高随外露长度平方的倒数变化。
// 上下两条慢放波形共用同一时间窗。静音也能比较波峰疏密。
island[7]=function(L){
 const lens=[300,231,174],words=['长','中','短'],choices=L===2?[0,1,2]:[0,2],target=L===2?1:2;
 let current=0,sounded=-1,heard=false,mask=0,kind='',elapsed=0,done=false,grab=null;
 let own=null,audioNode=null;
 const intro=L?'先听小鸟，再拨尺子配对！':'长尺和短尺各拨一次！';
 say(intro);
 function singleTone(which){
  if(!hasSound||!window.AudioContext)return;
  try{
   const audio=ac||(own??=new AudioContext());
   if(audio.state==='suspended')audio.resume();
   const at=audio.currentTime,d=.77,osc=audio.createOscillator(),v=audio.createGain();
   osc.type='sine';osc.frequency.setValueAtTime(238*(lens[0]/lens[which])**2,at);
   v.gain.setValueAtTime(.0001,at);v.gain.linearRampToValueAtTime(.11,at+.012);v.gain.exponentialRampToValueAtTime(.0001,at+d);
   osc.connect(v).connect(audio.destination);osc.start(at);osc.stop(at+d);audioNode=osc;
  }catch{}
 }
 function hit(sample=false){
  if(kind||done)return;
  if(!sample&&L&&!heard){say('先点小鸟，听听它的声音。');return}
  elapsed=0;kind=sample?'bird':'tip';
  singleTone(sample?target:current);
  if(!sample)sounded=current;
  say(sample?'听一听，看看波浪线！':['长尺在振动。','中尺在振动。','短尺在振动。'][current])
 }
 function select(which){
  if(kind||done)return;
  if(current!==which)sounded=-1;
  current=which;say(L&&!heard?'先听听小鸟的声音！':'点尺尖，拨一拨！')
 }
 function finish(){
  if(kind==='bird'){heard=true;say('哪种长度的声音和它一样？')}
  else if(L===0){
   mask|=1<<current;
   if(mask===5){done=true;win('短尺振动快，声音更高！')}
   else say(current===0?'再拨一次短尺吧！':'再听听长尺吧！')
  }else if(current===target){done=true;win('振动一样快，音高相同！')}
  else say(current>target?'声音太高，把尺拉长。':'声音太低，把尺缩短。');
  kind=''
 }
 function wave(x,y,k,label,f,tint){
  local(x,y,1,()=>{
   tag(-97,-19,194,38,8,'#291c3a');tag(-95,-17,190,34,6,'#bd8264');tag(-94,-16,188,32,6,'#402c4b');
   txt(label,-69,0,13,snow);
   box(-46,0,128,1,'#946991');
   if(k<0){for(let j=0;j<3;j++)disc(4+j*12,0,2,2,amber);return}
   const freq=2*(lens[0]/lens[k])**2,P=[];
   for(let j=0;j<=128*f;j++)P.push([-46+j,ir(-Math.sin(j*pi*freq/64)*10)]);
   if(P.length>1){path(P,tint,2.4);disc(...P[P.length-1],2,2,snow)}
  })
 }
 function desk(){
  poly([[0,210],[204,210],[247,229],[247,249],[225,259],[0,259]],'#90462d','#502632',2);
  poly([[0,210],[206,210],[247,229],[0,229]],'#e99a4c');
  for(let j=0;j<40;j++)box((j*19)%193,211+(j*13)%16,15+j%27,1,j%2?'#ffe795':'#b65934');
  box(0,227,246,3,'#ffde7c');box(0,231,245,4,'#c96434');box(0,241,245,2,'#5e2d2c');
  planks(0,252,196,114);box(0,252,195,9,'#56263598');
  planks(199,248,29,112);box(199,248,29,7,'#56263598')
 }
 function pencils(){
  local(39,164,1,()=>{
   disc(0,60,35,4,'#7a353b98');
   for(let i=0;i<6;i++){
    c.save();c.translate(i*6-15,5);c.rotate((i-2.5)*.12);
    let h=41+(i*13)%31,color=['#eb3244','#fe7c23','#94b935','#3ddab9','#497ae2','#ce4d88'][i];
    box(-4,-h,8,h+10,'#542744');box(-3,-h,6,h+10,color);box(-2,-h,1,h,'#fff9ab');
    poly([[-4,-h],[0,-h-13],[4,-h]],'#ffe499');poly([[-2,-h-6],[0,-h-13],[2,-h-6]],color);
    c.restore()
   }
   tag(-27,-3,54,60,7,'#653945');tag(-25,-2,50,56,6,'#dba871');tag(-22,0,39,51,5,'#ffefb6');
   box(-22,4,39,3,'#f07b40');box(-22,43,39,3,'#f07b40');box(17,0,5,48,'#e5bc86');
   flower(-1,24,1.8)
  })
 }
 function clampArt(){
  path([[263,176],[191,176],[182,185],[182,258],[190,266],[238,266]],'#592a33',28);
  path([[263,176],[191,176],[182,185],[182,258],[190,266],[238,266]],'#b9292b',23);
  path([[263,172],[191,172],[178,185],[178,255],[189,265],[235,265]],'#ee4731',13);
  path([[254,167],[192,167],[175,183],[175,222]],'#ff7d50',3);
  box(193,167,14,2,'#ffd483');
  tag(224,179,44,18,3,'#582336');tag(226,181,40,14,3,'#f24a2e');
  box(227,192,39,4,'#5c4157');
  box(222,244,12,38,'#573546');
  for(let j=0;j<7;j++){box(223,246+5*j,10,3,'#a59498');box(224,246+5*j,5,2,'#f8d4a8')}
  tag(212,242,32,9,3,'#492938');tag(214,243,28,5,2,'#c9a8ad');box(216,243,13,3,'#fff1bc');
  tag(207,276,42,7,3,'#572738');box(209,277,37,3,'#efc5ab')
 }
 function ruler(d){
  const len=lens[current],end=244+len,back=end-419;
  // 夹具内的尺段不动，自由端振幅最大。
  function offset(x){const u=clamp((x-244)/len,0,1);return d*u*u*(1.5-.5*u)}
  for(let j=0;j<420;j+=2){
   const x=back+j,y=196+ir(offset(x));
   box(x,y,2,31,'#713225');box(x,y+2,2,27,'#e67a27');box(x,y+2,2,23,'#ffbd36');
   box(x,y+2,2,3,'#ffe588');box(x,y+7,2,6,'#fdd561');
   if(!((j+10)%10))box(x,y+3,2,(j+10)%50?6:13,'#8b4426');
   box(x,y+24,2,1,'#ffe783')
  }
  box(end-1,196+ir(d),2,31,'#8f3b24');
  if(kind==='tip'&&!lowMotion){
   for(let j=0;j<2;j++)path([[end+6+j*8,197+d],[end+12+j*8,208+d],[end+13+j*8,216+d],[end+6+j*8,225+d]],snow,2)
  }
 }
 return{
  buttons(){
   const opts=choices.map(k=>[words[k]+'尺',()=>select(k),current===k,!!kind]);
   if(L)opts.unshift(['听小鸟',()=>hit(true),kind==='bird',!!kind]);
   return [...opts,[kind?'听一听':'拨尺子',()=>hit(),false,!!kind]]
  },
  down(x,y){
   if(done||kind)return;
   if(L&&y>=72&&y<160&&x>260){hit(true);return}
   if(!L&&x>274&&x<459&&y>90&&y<144){select(x<365?0:2);hit();return}
   if(x>220&&x<595&&y>158&&y<249)grab={x,y,which:current,bend:0}
  },
  move(x,y){
   if(!grab)return;
   if(Math.abs(y-grab.y)>Math.abs(x-grab.x)*1.3){grab.bend=clamp(y-grab.y,-31,31);return}
   grab.bend=0;if(Math.abs(x-grab.x)<7)return;
   const n=lens[grab.which]+x-grab.x;
   const k=choices.reduce((a,b)=>Math.abs(n-lens[a])<Math.abs(n-lens[b])?a:b);
   if(k!==current)select(k)
  },
  up(x,y){if(grab&&(Math.abs(grab.bend)>=8||Math.abs(x-grab.x)<7&&Math.abs(y-210)<45))hit();grab=null},
  cancel(){grab=null},
  stop(){if(audioNode)try{audioNode.stop()}catch{}audioNode=null;if(own)own.close().catch(()=>{})},
  draw(t,dt){
   if(kind){
    if(!hasSound&&audioNode){try{audioNode.stop()}catch{}audioNode=null}
    elapsed+=dt;if(elapsed>=.92)finish()
   }
   const u=lowMotion?0:t;
   const ratio=clamp(elapsed/.85,0,1);
   const oscillate=kind==='tip'&&!lowMotion?Math.sin(4*pi*ratio*(lens[0]/lens[current])**2)*24*(1-ratio):0;
   for(let j=0;j<16;j++){const x=(j*83+u*9)%640;box(x,95+(j*47)%154+Math.cos(u+j)*4,2,2,'#fff2a38c')}
   desk();
   ruler(grab?.bend||oscillate);clampArt();pencils();
   const dy=kind==='bird'&&!lowMotion?Math.cos(ratio*15)*7:Math.sin(u*3)*2;
   sprite(3,541,116+dy,90,87);
   if(L)wave(377,110,heard||kind==='bird'?target:-1,'小鸟',kind==='bird'?ratio:1,amber);
   else{
     for(let [idx,k] of [0,2].entries()){
       let x=312+idx*105;
       marker(x,118,words[k],current===k,55);
       star(x+36,118,1.5,!!(mask&(1<<k)))
     }
   }
   wave(380,261,sounded,'尺子',kind==='tip'?ratio:1,'#97fbe2');
   if(!kind&&!done){
    if(L&&!heard)point(485,93,u);
    else{point(234+lens[current],173,u);path([[323,164],[361,164]],snow,3);path([[329,159],[323,164],[329,169]],snow,3);path([[355,159],[361,164],[355,169]],snow,3)}
   }
  }
 }
}

})();

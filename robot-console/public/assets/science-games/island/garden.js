// 玻璃花房、露珠林、晚霞果园：同一坐标系中的精灵和可触碰道具。
(()=>{
const lerp=(a,b,u)=>a+(b-a)*u;
const layer=(render)=>{c.save();render();c.restore()};
function poly(pts,fill,edge,line=1){
 c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
 c.fillStyle=fill;c.fill();if(edge){c.strokeStyle=edge;c.lineJoin='round';c.lineWidth=line;c.stroke()}
}
function badge(label,x,y,color='#614032'){
 let r=label.length*7+9;
 tag(x-r,y-10,r*2,23,5,'#57312386');tag(x-r,y-11,r*2,22,5,color);tag(x-r+2,y-9,r*2-4,18,3,'#fff4d0');
 txt(label,x,y,14,color);
}
function handArrow(x,y,t,rot=0){
 local(x,y,1,()=>{c.rotate(rot);c.translate(0,2*Math.sin(3*t));poly([[-11,1],[0,-10],[11,1],[5,1],[5,9],[-5,9],[-5,1]],'#ffd854','#803e26',2);path([[-6,0],[0,-6],[5,-1]],'#ffffd0',2)})
}
function mote(t){
 for(let i=0;i<14;i++){
   let weight=Math.max(0,Math.cos(.8*t+13*i));
   if(weight>.2){let x=(21+57*i+7*t)%640,y=86+(i*37)%195+6*Math.sin(t+i);if(weight>.95)glint(x,y,2.5);else disc(x,y,1.6,1.6,'#fffbd89a')}
 }
}
function jarBase(x,Y,t,immersed){
 local(x,Y,1,()=>{
  const rim='#e9ffff',line='#327a98';
  tag(-53,-81,106,85,13,line);tag(-51,-80,102,82,12,'#87d7e8');tag(-48,-77,96,76,10,'#c6f2ec');
  tag(-42,-74,84,68,7,'#cee8d1');box(-44,-74,87,25,'#eaf2d6');
  tag(-46,-89,92,25,7,line);tag(-44,-88,88,22,6,rim);box(-41,-82,82,22,'#d6ecdb');
  disc(0,-87,46,7,line);disc(0,-87,45,6,rim);disc(0,-86,41,4,'#418bad');disc(0,-85,39,2.6,'#80d9df');
  const water=c.createLinearGradient(0,-50,0,-1);
  water.addColorStop(0,'#49d6f6');water.addColorStop(.48,'#179ee1');water.addColorStop(.91,'#1186ce');water.addColorStop(1,'#77edff');
  tag(-47,-48,94,48,8,water);disc(0,-48,47,5,'#92fcff');disc(0,-48,45,3,'#53c7e7');
  box(-42,-43,5,29,'#5cc8ee');box(31,-44,12,35,'#007ec950');box(-34,-9,28,3,'#4eb9ed');
  if(immersed){for(let i=0;i<9;i++){let u=(t*.4+.37*i)%1;disc(i%2?-27+i:23+i,-9-u*32,1+i%2,1.5+i%2,'#c8fdff97')}}
 })
}
function jarFront(x,Y,t){
 local(x,Y,1,()=>{
  // 留出透明的中央窗口，孩子能看到纸条有没有接触水面。
  path([[-45,-87],[-40,-84],[-26,-82],[29,-82],[41,-84],[45,-87]],'#69bbbb',2);
  path([[-45,-88],[-40,-85],[-26,-83],[29,-83],[41,-85],[45,-88]],'#ffffff',1.6);
  path([[-47,-48],[-39,-45],[-24,-44],[19,-44],[40,-45],[47,-48]],'#ceffff',1.5);
  path([[-45,-72],[-47,-68],[-47,-13],[-44,-8],[-39,-6]],'#f0fdff',2);
  path([[-39,-63],[-39,-55],[-40,-54]],'#ffffff',4);
  path([[43,-69],[46,-65],[46,-10],[42,-6],[28,-5]],'#d2ffff',2);
  box(35,-38,4,16,'#f1ffffaa');box(-47,-33,3,5,'#fdffee');box(-37,-79,21,2,'#ffffff');box(-13,-2,22,2,'#c2faff');
  glint(-41,-80,3.6+Math.sin(t*4),'#f5ffff')
 })
}
function strip(x,end,wet,plastic,t){
 const top=126,l=x-9,r=x+10;
 box(l,top,19,end-top,plastic?'#6d97a7':'#917264');box(l+1,top,17,end-top-1,plastic?'#82d3d6':'#feeeca');
 box(l+2,top,9,end-top-2,plastic?'#c4faee':'#fffdf0');box(l+11,top,2,end-top-2,plastic?'#e5ffff':'#ead5ac');
 if(plastic){
   for(let y=top+12;y<end-18;y+=19)poly([[l+2,y+3],[r-3,y],[r-3,y+4],[l+2,y+7]],'#f4fffec0')
 }else{
  if(wet>0){
   let y=lerp(end,top,clamp(wet,0,1));
   box(l,y,19,end-y,'#195da4');box(l+1,y,16,end-y-2,'#1397dd');box(l+3,y,6,end-y-2,'#69d6ff');
   for(let j=0;j<5;j++)box(l+1+j*3,y-2-j%3,3,3+j%3,'#67d7fe');
   if(wet<1)glint(r+1,y,4)
  }
  for(let i=0;i<10;i++)if(top+10*i<end-6)box(l+4+(i*5)%12,top+10*i,1,3,'#80593535')
 }
}
// 缓存纸巾吸水后的蓝色纹理及褐色虫款式，避免每帧渲染滤镜。
const tinted={};
function variant(key,x,y,w,h){
 let chip=tinted[key];
 if(!chip){
   const [sx,sy,sw,sh]=slices[key];
   chip=document.createElement('canvas');chip.width=sw;chip.height=sh;
   let b=chip.getContext('2d');b.drawImage(pics.pieces,sx,sy,sw,sh,0,0,sw,sh);
   const frame=b.getImageData(0,0,sw,sh),rgba=frame.data;
   for(let i=0;i<rgba.length;i+=4){
    if(!rgba[i+3])continue;
    let [r,g,bl]=[rgba[i],rgba[i+1],rgba[i+2]];
    if(key==='paper'){
      if(bl+33<r&&bl+21<g)continue;
      const q=Math.max(0,(r+g+bl)/3-22)/233;
      rgba[i]=22+58*Math.pow(q,6);rgba[i+1]=30+165*q*q;rgba[i+2]=54+201*q
    }else if(g>bl*1.15&&g>r*.79){
      rgba[i]=g*.93;rgba[i+1]=.58*r;rgba[i+2]=bl*.5
    }
   }
   b.putImageData(frame,0,0);tinted[key]=chip
 }
 c.drawImage(chip,ir(x-w/2),ir(y-h/2),w,h)
}
function daisy(x,y,wet,t){
 const d=100;
 cut('paper',x,y,d,d);
 if(wet>0){
   layer(()=>{
    c.beginPath();c.rect(x-58,y+56-Math.min(1,wet)*114,116,114);c.clip();
    variant('paper',x,y,d,d)
   });
   // 花芯不参与染色。
   layer(()=>{c.beginPath();c.arc(x,y,10,0,pi*2);c.clip();cut('paper',x,y,d,d)});
   if(wet>=1){glint(x+44,y-31,3+Math.sin(t*4));glint(x-40,y+25,3)}
 }
}
island[2]=function(L){
 const pair=L===1,low=266,high=241;
 let jars=(pair?[218,422]:[320]).map((x,i)=>({x,Y:low,h:0,raised:false,plastic:i===1,seen:false,wet:0,hasTouch:false}));
 let long=false,observing=false,grip=null,done=false;
 const tip=()=>L===2&&grip?.moved?clamp(ir(grip.until),174,242):L===2?(long?(observing?234:212):(observing?204:180)):205;
 say(['向上拖杯子，碰到纸条！','把两个杯子都抬起来！','水面低，换条纸巾试试！'][L]);
 function lift(j,up){
   if(done||L===2)return;
   j.raised=up;if(!up)say(j.wet>0?'纸条离开水，水痕停下啦。':'纸条还没有碰到水哦！');
 }
 function setLength(b){if(!done){long=b;observing=false;jars[0].wet=0;say(b?'纸条变长啦，试一试！':'短纸条能碰到水吗？')}}
 function test(){if(done||observing)return;observing=true;say(long?'碰到水啦，看水痕！':'还差一点，纸条不够长。');if(!long)effect('land')}
 function update(j,dt){
   if(grip?.j!==j||!grip.moved)j.Y=lerp(j.Y,j.raised?high:low,Math.min(1,dt*13));
   const contact=tip()>=j.Y-48&&(L!==2||observing);
   if(contact&&!j.hasTouch&&!done){say(j.plastic?'塑料带上，水没有爬起来。':'看！水痕往上爬了。');effect('land')}
   j.hasTouch=contact;
   if(contact){
    j.h+=dt;if(!j.plastic)j.wet=Math.min(2,j.wet+dt*1.07);
    if(j.plastic?j.h>=1:j.wet>=2)j.seen=true;
   }
 }
 return {
  draw(t,dt){
   mote(t);
   for(const j of jars){
    update(j,dt);
    const {x,Y,plastic,wet}=j;
    disc(x,266,60,8,'#5d38195e');disc(x+3,267,47,4,'#512d285a');
    jarBase(x,Y,t,j.hasTouch);
    strip(x,tip(),wet,plastic,t);
    jarFront(x,Y,t);
    daisy(x,119,wet-1,t);
    if(grip?.j===j&&L===2&&grip.moved)glint(x+10,tip(),4);
    if(pair)badge(plastic?'塑料带':'纸巾条',x,274);
    if(L!==2&&!j.raised&&grip?.j!==j&&!j.seen)handArrow(x+68,221,t);
    if(L===2&&!observing)handArrow(x+72,178,t,Math.PI);
    if(j.seen&&pair)star(x+47,268,1.6);
   }
   if(!done&&jars.every(j=>j.seen)){done=true;win(['纸巾吸水，花瓣变蓝啦！','纸巾吸水，塑料带没变！','够到水，纸花就能喝水啦！'][L])}
   else if(pair&&!done&&jars.filter(j=>j.seen).length===1&&!jars.find(j=>!j.seen).raised&&jars.every(j=>!j.prompted)){
     jars[0].prompted=true;say('再抬起另一杯，比较一下！')
   }
  },
  buttons(){
   if(L===2)return [['短纸条',()=>setLength(false),!long],['长纸条',()=>setLength(true),long],['试一试',test,false,observing&&long]];
   if(pair)return [['抬左杯',()=>lift(jars[0],true),jars[0].raised],['抬右杯',()=>lift(jars[1],true),jars[1].raised]];
   return [['放低',()=>lift(jars[0],false),!jars[0].raised],['抬起来',()=>lift(jars[0],true),jars[0].raised]]
  },
  down(x,y){
    const j=jars.find(o=>Math.abs(o.x-x)<87);
    if(j&&y>77&&y<287)grip={j,y,initial:j.Y,until:tip(),moved:false}
  },
  move(x,y){
   if(!grip)return;
   if(Math.abs(y-grip.y)>4)grip.moved=true;
   if(grip.moved&&L===2){grip.until=y;observing=false;long=y>=209;grip.j.wet=0}
   if(grip.moved&&L!==2)grip.j.Y=clamp(grip.initial+y-grip.y,high,low)
  },
  up(x,y){
   if(!grip)return;
   const {j,moved}=grip;grip=null;
   if(L===2){if(moved)setLength(y>=209);test()}
   else lift(j,moved?j.Y<(low+high)/2:!j.raised)
  },cancel(){grip=null}
 }
};

// 被观察的小虫不变色。拖动时仅移动背景叶片，瓢虫和露珠作为参照。
const leafPaint=[
 ['#21442a','#4e822c','#87be47','#a5da61','#c6ed7b','#659637'],
 ['#7c421b','#c07d1d','#ffca36','#ffdf5c','#fff294','#ca8a27'],
 ['#542b22','#863b1d','#bb6030','#d9823c','#f6bd6c','#964420']
];
function leaf(x,y,w,h,col){
 const [edge,shadow,body,face,sun,vein]=leafPaint[col];
 layer(()=>{
  c.translate(ir(x),ir(y));c.scale(w/300,h/122);
  function axis(u){return 31-66*u-7*Math.sin(u*pi)}
  function amplitude(u){return 58*Math.pow(Math.sin(clamp(u,0,1)*pi),.74)}
  const half=(s,scale,offset=0)=>Array.from({length:33},(_,i)=>{const u=i/32;return [ir(300*u-150),ir(axis(u)+s*amplitude(u)*scale+offset+(i%2)*s*2)]});
  const top=half(-1,1),bottom=half(1,1),mid=half(1,0);
  poly([...top,...bottom.slice().reverse()],shadow,edge,4);
  poly([...half(-1,.97),...half(1,.88).reverse()],body);
  poly([...half(-1,.93),...mid.slice().reverse()],face);
  poly([...half(-1,.95),...half(-1,.85).reverse()],sun);
  // 叶脉按叶片中心线向两侧自然分叉。
  for(let j=0;j<7;j++){
   const u=.08+j*.109,px=300*u-150,py=axis(u);
   for(let side of [-1,1]){
    const v=u+.135,dx=v*300-150,dy=axis(v)+side*amplitude(v)*.88;
    const points=[[px,py],[px+12,py+side*6-2],[px+25,dy*.55+py*.45],[dx,dy]];
    path(points,side===1?shadow:vein,3);
    path(points.map(([x0,y0])=>[x0,y0-2]),side===1?face:sun,1.4);
    path([points[2],[dx+11,dy-side*10]],side===1?vein:body,1.4)
   }
  }
  path([[-174,37],...mid],edge,6);path([[-174,36],...mid],vein,4);path([[-174,35],...mid],sun,1.4);
  for(let i=0;i<20;i++){
    const u=.13+(i*31%77)/100, xx=ir(300*u-150), yy=ir(axis(u)+(i%2===0?1:-1)*amplitude(u)*(.25+i%4*.13));
    box(xx,yy,3+i%4,2,(i%3===1?sun:shadow)+'88')
  }
 })
}
function dew(x,y,s){
 local(x,y,s,()=>{
  disc(2,4,11,9,'#29552362');disc(0,0,10,9,'#24584c');disc(0,1,10,8,'#a4e6bb');disc(0,-1,8,7,'#55ad94');disc(1,-3,7,5,'#9ed6ae');
  disc(-3,-4,3.6,3,'#ffffed');disc(4,3,2,1,'#ecffdd')
 })
}
function lady(x,y,s){
 local(x,y,s,()=>{
   for(let j=-1;j<=1;j++)path([[9*j-3,-13],[7*j,0],[9*j+4,12]],'#282433',2);
   disc(13,-2,6,7,'#322334');disc(15,-4,1.3,1.3,'#ffffe7');
   disc(0,0,13,11,'#242232');disc(-1,-1,12,10,'#b22d17');disc(-2,-3,11,8,'#f95726');
   path([[-12,2],[9,-1]],'#411e1e',1.5);
   for(const [dx,dy] of [[-6,-3],[3,-6],[2,4],[-5,6]])disc(dx,dy,2.5,2.2,'#311e28');
   disc(-4,-8,3,1.4,'#ffdaad')
 })
}
function worm(x,y,w,brown,t){
 layer(()=>{

   disc(x,y+w*.15,w*.43,w*.074,brown?'#63261666':'#44681666');
   (brown?variant:cut)('bug',x,y,w,w*.64)
 })
}
island[3]=function(L){
 const group=L===1,hide=L===2;
 let bg=hide?1:0,last=bg,slip=1,seen=hide,slot=-1,drag=null,done=false;
 let spots=group?[[132,174],[326,196],[521,165]]:[[325,175]];
 say(['换张黄叶，找找小绿虫！','换片叶子，找出小绿虫！','哪片叶子能藏住小褐虫？'][L]);
 function change(n){
   if(done)return;
   if(n!==bg){last=bg;bg=n;slip=0;slot=-1}
   if(!hide){if(bg===1)seen=true;say(group?'小绿虫在哪片叶子上？':bg===1?'看见啦？点一下小绿虫！':'拉动叶柄，换成黄叶试试！')}
   else say('小褐虫藏好了吗？')
 }
 function find(n){
  if(done)return;
  if(!seen){change(1);if(group&&n===0){say('背景换了，小虫还在原处吗？')}return}
  if(hide){
    if(bg!==2){say('颜色差得远，再换一片！');effect('land');return}
  } else if(n!==0){
   slot=n;say(n===1?'这是瓢虫，找小绿虫哦！':'那是露珠，再看看触角！');effect('land');return
  }
  done=true;win(['换了黄叶，小绿虫更显眼！','找到了！它的颜色没变。','藏好了！相近的颜色难发现。'][L])
 }
 function drawOne(t,x,y,i){
   const w=group?173:408, h=group?114:147;
   const u=1-Math.pow(1-slip,3);
   if(!group&&slip<1){
    layer(()=>{c.globalAlpha=1-u;leaf(x-ir(70*u),y,w,h,last)})
   }
   layer(()=>{c.globalAlpha=.2+.8*u;leaf(x+ir(60*(1-u)),y,w,h,bg)});
   if(i===0)worm(x,y-7,group?91:149,hide,t);
   if(i===1)lady(x,y-7,1.7);
   if(i===2)dew(x,y-7,1.7);
   if(group){dew(x+48,y+4,.67);dew(x-51,y-9,.78)}
   if(slot===i)glint(x+22,y-31,4);
   if(done&&i===0)star(x+43,y-47,1.8);
 }
 return {
  draw(t,dt){
   slip=Math.min(1,slip+dt*3.9);
   mote(t);
   for(let i=0;i<spots.length;i++)drawOne(t,...spots[i],i);
   if(group){
    for(let i=0;i<3;i++)badge(['左边','中间','右边'][i],spots[i][0],267)
   }else{
    lady(219,212,1.36);dew(401,195,1);dew(449,126,.78);dew(191,162,.66);
    if(!seen||hide&&!done)handArrow(72,224,t,Math.PI/2);
    if(done&&!hide){
      // 比较图中两只虫大小、位置一致，只有背景变化。
      for(let i=0;i<2;i++){
       let x=91+i*455;
       disc(x,178,65,64,'#533c24');disc(x,178,62,61,'#ffecc1');disc(x,178,58,57,'#285a33');
       layer(()=>{c.beginPath();c.arc(x,178,56,0,pi*2);c.clip();leaf(x,178,186,108,i);worm(x,173,89,false,t)})
      }
    }
    badge(['绿叶','黄叶','枯叶'][bg],320,270);
   }
   // 停留时从当前画面取样，沿真实位置移动放大镜。拖出放大镜后松手不触发选择。
   if(drag&&!drag.sliding&&t-drag.at>.34){
    drag.zoom=true;
    const sx=clamp(drag.sx,35,605),sy=clamp(drag.sy,80,265);
    const rx=sx>435?sx-95:sx+95,ry=clamp(sy-24,98,217);
    layer(()=>{
      c.beginPath();c.arc(rx,ry,52,0,pi*2);c.clip();
      c.drawImage(screenCanvas,2*sx-61,2*(sy+stageY)-61,122,122,rx-52,ry-52,104,104)
    });
    path([[rx+39,ry+39],[rx+58,ry+58]],'#5c3922',14);
    path([[rx+39,ry+39],[rx+58,ry+58]],'#e99847',7);
    for(let [r,width,color] of [[53,9,'#482826'],[53,5,'#fed05f'],[55,1,'#fff7d5']]){
      c.beginPath();c.arc(rx,ry,r,0,pi*2);c.strokeStyle=color;c.lineWidth=width;c.stroke()
    }
    glint(rx-32,ry-43,3);
   }
  },
  buttons(){
   if(group)return [...['左边','中间','右边'].map((s,i)=>[s,()=>find(i),slot===i]),['换背景',()=>change(1-bg)]];
   return [...(hide?['绿叶','黄叶','枯叶']:['绿叶','黄叶']).map((s,i)=>[s,()=>change(i),i===bg]),[hide?'藏好了':'找到了',()=>find(0)]]
  },
  down(x,y){if(y>=79&&y<=287)drag={x,y,sx:x,sy:y,at:time,zoom:false}},
  move(x,y){
    if(!drag)return;
    drag.sx=x;drag.sy=y;
    if(!drag.zoom&&Math.hypot(x-drag.x,y-drag.y)>18)drag.sliding=true
  },
  up(x,y){
    if(!drag)return;
    if(drag.zoom){drag=null;return}
    let dx=x-drag.x,dy=y-drag.y;drag=null;
    if(Math.abs(dx)>22||Math.abs(dy)>25){change(hide?(bg+(dx<0?2:1))%3:1-bg);return}
    if(group){
      let i=spots.findIndex(([sx,sy])=>Math.abs(x-sx)<89&&(Math.abs(y-sy)<59||y>243));
      if(i>=0)find(i);else change(1-bg);
    }else if(Math.abs(x-325)<91&&Math.abs(y-169)<58)find(0);
    else change(hide?(bg+1)%3:1-bg)
  },cancel(){drag=null}
 }
};

// 访花顺序由孩子决定。花粉到达花朵和完成同种传粉是两个不同的反馈。
island[10]=function(L){
 const positions=[[[147,208,0],[492,207,0]],[[116,212,0],[320,180,1],[526,212,0]],[[92,214,0],[245,168,1],[397,214,0],[550,168,1]]][L];
 const nodes=positions.map(([x,y,kind],i)=>({x,y,kind,i,done:false,other:false}));
 const radius=[66,59,51][L],names=['苹果花','南瓜花'];
 let queued=null,launchPoint=null;
 let bee={x:L===1?214:316,y:112,dir:1},trip=null,source=null,history=[],drop=-1,flare=0,finished=false,drag=null,pathHint=null;
 const title=L===0?'先点一朵苹果花！':L===1?'把花粉送给另一朵苹果花！':'帮两种花传粉，每次送一种。';
 say(title);
 function selectFlower(n){
   if(trip||finished)return; if(n.done){say('这朵送过啦，看看别的花！');return}
   if(n===source){say('要飞向另一朵同种的花！');return}
   let sign=n.x>320?1:-1;
   let size=L===2?78:89;
   let end={x:n.x-sign*size*.36,y:n.y-size*.29};
   bee.dir=sign;trip={n,from:{...bee},end,u:0};effect('fly');drop=-1;
 }
 function land(n){
   drop=n.i;flare=1;
   if(!source){
     if(L===1&&n.kind===1){say('从苹果花出发，找它的伙伴！');return}
     source=n;say('带上花粉，去找另一朵'+names[n.kind]+'！');return
   }
   if(n.kind!==source.kind){
     n.other=true;effect('land');say('花不一样！再找'+names[source.kind]+'。');return
   }
   source.done=n.done=true;n.delivered=true;
   history.push([source,n]);source=null;
   if(history.length===(L===2?2:1)){
      finished=true;win(L===2?'两种花都收到花粉了！':'花粉落到另一朵花的柱头啦！')
   } else {say('送到啦！再帮另一种花！');effect('toggle')}
 }
 function motion(dt){
   flare=Math.max(0,flare-dt*1.8);
   if(!trip)return;
   trip.u=Math.min(1,trip.u+dt/.76);
   let {n,from,end,u}=trip,v=u*u*(3-2*u);
   bee.x=lerp(from.x,end.x,v);
   bee.y=Math.max(98,lerp(from.y,end.y,v)-Math.sin(pi*v)*49);
   if(u===1){
     trip=null;land(n);
     if(queued&&!finished&&source===n){const next=queued;queued=null;selectFlower(next)}
     else queued=null
   }
 }
 function drawPlant(n,t){
   const {x,y,kind,done,i}=n,s=radius;
   let side=x>320?1:-1;
   const x1=x+side*14;
   for(let [width,col,dx] of [[11,'#274926',0],[7,'#6b9e26',0],[2,'#e1e669',-2]]){
    path([[x+dx,y],[x1+dx,y+47],[x1+side*10+dx,290],[x1+side*50+dx,360]],col,width)
   }
   for(let [xx,yy,angle] of [[x1+28,y+69,-.48],[x1-27,y+77,.89]]){
     local(xx,yy,.25,()=>{c.rotate(angle);leaf(0,0,283,132,0)})
   }
   let u=(drop===i?flare:0);
   local(x,y,1+.065*u,()=>{
    if(source===n||done||pathHint===i){
      c.save();c.setLineDash([4,7]);c.lineDashOffset=-t*12;c.strokeStyle=done?'#fffbc1':'#fff690';c.lineWidth=3;
      c.beginPath();c.arc(0,0,s+4,0,pi*2);c.stroke();c.restore();
    }
    cut(kind?'pumpkin':'apple',0,0,2*s,2*s);
    // 花心上浅色圆点表示柱头，周围的微粒从花药移动到绒毛。
    disc(0,-2,5,5,'#947024');disc(-1,-3,3,3,'#e6e980');
    if(n.other)disc(8,5,2,2,'#e88c2a');
    if(n.delivered){for(let k=0;k<7;k++)disc(5*Math.cos(k),-2+4*Math.sin(k),2.2,2.2,'#ffb513')}
    if(u){
     for(let j=0;j<10;j++){
       let ang=j*2.4,rx=11+(1-u)*42;
       let xx=rx*Math.cos(ang),yy=rx*Math.sin(ang)-15*(1-u);
       disc(xx,yy,3*u+1,3*u+1,'#d4791c');disc(xx-1,yy-1,2*u+1,2*u+1,'#fff084');
     }
    }
   });
   if(done)star(x+s*.7,y+s*.53,1.52);
   badge((i+1)+'号花',x,274,done?'#146449':'#614032')
 }
 function drawBee(t){
   let size=L===2?78:89;
   let yy=bee.y+(trip?0:2.7*Math.sin(t*3));
   local(bee.x,yy,1,()=>{
     c.scale(bee.dir,1);
     cut('bee',0,0,size,size*.91);
     if(source){
      for(let i=0;i<9;i++){
       const xx=-21+i%3*5,yy=12+Math.floor(i/3)*4;
       disc(xx,yy,3.3,3.3,'#b75714');disc(xx-1,yy-1,2.2,2.2,'#ffe54e')
      }
      glint(-24,17,3+Math.sin(t*4))
     }
     if(trip){
       for(let j=0;j<3;j++)box(-57+(j%2)*4,3+j*4,7+j,'#fffac5')
     }
   })
 }
 function between(a,b,t,ghost=false){
   for(let j=1;j<27;j++){
    let u=j/28;
    let x=lerp(a.x,b.x,u),y=lerp(a.y,b.y,u)-Math.sin(pi*u)*(ghost?20:61);
    let r=ghost?1.4:j%3===0?2.6:1.8;
    disc(x,y,r+1,r+1,'#9c64168e');disc(x,y,r,r,j%3===0?'#fffde4':'#ffd947')
   }
 }
 function pick(x,y){
  return nodes.find(n=>Math.hypot(n.x-x,n.y-y)<radius+13||(Math.abs(x-n.x)<40&&y>=248&&y<289))
 }
 return {
  draw(t,dt){
   motion(dt);mote(t);
   history.forEach(([a,b])=>between(a,b,t));
   if(drag)between(launchPoint||bee,drag,t,true);if(queued&&trip)between(trip.n,queued,t,true);
   for(let n of nodes)drawPlant(n,t);
   drawBee(t);
   if(L===0&&!trip&&!finished){let target=source===null?nodes[0]:nodes[1-source.i];handArrow(target.x,118,t,pi)}
  },
  buttons(){
   let opts=nodes.map(n=>[(n.i+1)+'号花',()=>selectFlower(n),n===source||n.done,Boolean(trip)||n.done]);
   if(L===1||L===2)opts.push(['重飞',()=>{
      source=null;history=[];drop=-1;bee={x:L===1?214:316,y:112,dir:1};nodes.forEach(n=>{n.done=false;n.other=false;n.delivered=false});say(title)
   },false,Boolean(trip)]);
   return opts
  },
  down(x,y){if(!trip){launchPoint=pick(x,y);drag={x,y}}},
  move(x,y){if(drag){drag={x,y};pathHint=pick(x,y)?.i}},
  up(x,y){
    if(!drag)return;
    const start=launchPoint,n=pick(x,y);launchPoint=null;drag=null;pathHint=null;
    if(!source&&start&&n&&start!==n&&!start.done&&!n.done){
     queued=n;selectFlower(start)
    }else if(n)selectFlower(n);else if(!trip)say('点一朵花，让蜜蜂飞过去！')
  },
  cancel(){drag=null;pathHint=null;launchPoint=null}
 }
};
})();

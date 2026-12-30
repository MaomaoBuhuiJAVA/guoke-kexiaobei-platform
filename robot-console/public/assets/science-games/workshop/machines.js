// 小贝造物所 · 机械工坊
(()=>{
const P=Math.PI,T=2*P,{sin,cos,abs,hypot}=Math;
const near=(x,y,u,v,r)=>hypot(x-u,y-v)<=r;
function at(x,y,a,paint){c.save();c.translate(x,y);c.rotate(a);paint();c.restore()}
function fill(f,s,w=1){if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
function radial(x,y,r,...cols){
 const v=c.createRadialGradient(x,y,0,x,y,r);
 cols.forEach((z,i)=>v.addColorStop(i/(cols.length-1),z));return v
}
function glow(x,y,r,bright='#ffde7faa'){oval(x,y,r,r,radial(x,y,r,bright,'#ffc35e4a','#ffce7800'))}
function brass(x,y,w) {return grad(x-w,y,x+w,y,'#6e3518','#f7bf59','#fff0b7','#b76a27','#75330f','#d59142')}
function rivet(x,y,r=7){
 oval(x,y+2,r+1,r+1,'#3a150d99');
 oval(x,y,r,r,radial(x-r*.34,y-r*.44,r*1.33,'#fffde0','#eca336','#833314'),'#63330f',.9)
}
function grain(x,y,w,h,n=65){
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
 for(let i=0;i<n;i++){
   const a=x+w*(.5+.57*cos(122*i)),b=y+h*(.5+.5*sin(41*i)),l=(.09+.07*sin(i*13))*w;
   c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(a+l,b+sin(i)*8,a+l*2,b+2);fill(null,i%3?'#7c2e191a':'#ffe9b34c',.6+i%4*.35)
 }
 c.restore()
}
function jumping(start,t){return sin(P*clamp((t-start)/.5,0,1))*21}
function dotted(x,y,r,hue) {
 c.save();c.setLineDash([7,6]);oval(x,y,r,r*.57,'#fffbe625',hue,3);c.restore()
}
function insect(t,x,y,i){
 let u=x+sin(t*.43+i)*26,v=y+cos(t*.89+i*4)*12;
 c.save();c.globalAlpha=.52+.43*cos(t*2+i*3);glow(u,v,11);oval(u,v,2.3,2.3,'#fff6a2');c.restore()
}
const tone=[
 ['#ff8864','#e8492c','#a32119','#63180d'],['#ffed8b','#f4b326','#d68014','#7e330b'],
 ['#81c4b8','#338f82','#1f7067','#10463f'],['#ffbc8b','#e87d43','#ac492a','#693820']
];
const tilt=.56;
function wheel(w,x,y){
 const {n,r,k,a}=w,[hi,mid,shade,dark]=tone[k];
 shadow(x,y+24,r+12,r*.64,.38);
 at(x,y,0,()=>{
   c.lineJoin='round';
   // Equal tooth pitch and opposite adjacent phases.
   const g=new Path2D();
   for(let i=0;i<n;i++)for(const [o,d] of [[-.3,-7],[-.18,6],[.18,6],[.3,-7]]){
      let b=a+(i+o)*T/n;
      g.lineTo(cos(b)*(r+d),sin(b)*(r+d)*tilt)
   }
   g.closePath();
   const depth=grad(-r,0,r,0,dark,shade,mid,shade,dark)
   for(let j=20;j>0;j-=2){
     c.save();c.translate(0,j);c.fillStyle=depth;c.strokeStyle=j===20?dark:'#3f17080f';c.lineWidth=2;c.fill(g);c.stroke(g);c.restore()
   }
   c.fillStyle=grad(-r,-r*.55,r,r*.42,hi,mid,mid,shade);c.strokeStyle=dark;c.lineWidth=2.6;c.fill(g);c.stroke(g)
   c.save();c.clip(g);c.translate(0,2);c.strokeStyle=hi;c.lineWidth=3;c.stroke(g);
   c.scale(1,tilt);c.rotate(a);grain(-r,-r,2*r,2*r,65);c.restore();
   oval(0,0,r*.64,r*.64*tilt,null,'#52240f46',2);oval(0,-1,r*.62,r*.62*tilt,null,'#fff9c565',1.6);
   for(let j=0;j<4;j++){
    let b=a+j*P*.5,px=cos(b)*r*.79,py=sin(b)*r*.79*tilt;
    oval(px,py,8,5,'#52261478');oval(px,py-1,7,4,j?'#ffdd965c':'#fffbd9')
   }
   oval(0,0,21,14,'#58230c');rr(-20,-15,40,16,4,brass(0,0,20));
   oval(0,-13,20,11,'#feb853','#76400d');rivet(0,-14,7);
   if(k===0){
     let u=cos(a)*r*.65,v=sin(a)*r*.65*tilt;
     line(0,-7,u,v-7,'#632f14',26);line(0,-14,u,v-14,'#f0b656',25);line(0,-14,u,v-14,'#bd712c',18);rivet(0,-15,7);
     rr(u-12,v-66,24,55,10,brass(u,v,14),'#844c1e',1.5);
     oval(u,v-69,21,23,radial(u-8,v-77,29,'#ffdda2','#d3893a','#863710'),'#7d380e',1.5);
     oval(u-5,v-80,8,4,'#ffecb1a9')
   }
 })
}
function carousel(x,y,a,t,spinning){
 at(x,y,0,()=>{
   shadow(0,0,118,56,.42);rr(-112,-25,224,29,8,brass(0,0,119));
   oval(0,2,112,37,brass(0,0,125),'#753914');
   oval(0,-9,112,37,grad(0,-42,0,40,'#963d21','#f2b955','#bc4b25'),'#93431a',3);
   oval(0,-20,112,36,grad(-89,-20,87,-10,'#f7ca79','#fff0bc','#d97e32'),'#9b4a1d',2.5);
   for(let j=0;j<12;j++){const d=T*j/12+a;if(sin(d)>0)oval(110*cos(d),-2+31*sin(d),4,4,'#fff8d8')}
   // Depth-sort the orbiting horses and occlude the back row with the axle.
   const angles=[0,1,2,3].map(k=>a+T*k/4+.59).sort((a,b)=>sin(a)-sin(b));
   let post=false;
   for(const theta of angles){
    let z=sin(theta),u=cos(theta)*86,v=-20+z*26;
    if(!post&&z>=0){rr(-19,-188,38,163,8,brass(0,0,20));oval(0,-25,19,7,'#d49442');post=true}
    let f=1+z*.12;
    rr(u-4,-167,8,v+168,4,brass(u,0,5),'#a0642f',1);
    for(let k=0;k<7;k++)line(u-3,-148+k*16,u+3,-144+k*16,'#f9d686',1.5)
    art('horse',u,v-66+sin(theta*2+t*.65)*(spinning?13:2),84*f,78*f,0,z>0)
   }
   oval(0,-168,133,21,'#713518')
   const edge=z=>[133*cos(z),-173+22*sin(z)],edges=[0,P];
   for(let j=0;j<14;j++){let b=(a+j*T/14)%T;if(b<0)b+=T;if(b>0&&b<P)edges.push(b)}
   edges.sort((a,b)=>a-b)
   for(let j=1;j<edges.length;j++){
    const [x1,y1]=edge(edges[j-1]),[x2,y2]=edge(edges[j]);
    const isRed=(Math.floor(((edges[j-1]+edges[j])*.5-a)*14/T)&1)===0;
    const material=isRed?grad(0,-264,4,-160,'#a92c20','#ff6844','#ad2c1e'):grad(0,-264,4,-160,'#e79b4d','#fff2ba','#edc885');
    c.beginPath();c.moveTo(0,-258);c.quadraticCurveTo(x2*.37,-201,x2,y2);c.lineTo(x1,y1);c.quadraticCurveTo(x1*.37,-201,0,-258);fill(material,material,1.5);
    c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.lineTo(x2,y2+8);c.quadraticCurveTo((x1+x2)/2,y1+31,x1,y1+8);c.closePath();fill(grad(x1,y1,x1,y1+23,'#f7c768','#a6561a'),'#fbe698',1);
    if(spinning)glow(x1,y1+7,12);
    rivet(x1,y1+7,4.7)
   }
   rivet(0,-259,13);if(spinning)glow(0,-259,27)
 })
}
games[18]=function(L){
 const parts=L===2?[[170,16,96,0],[338,12,72,1,315],[494,14,84,3,490],[722,24,144,2]]:[[237,18,112.5,0],[462,18,112.5,1,456],[724.5,24,150,2]];
 const wheels=parts.map(([x,n,r,k,h],i)=>({x,n,r,k,h,in:!L||!h,a:i%2?P/n:0}));
 const last=wheels[wheels.length-1],red=wheels[0];
 let drag=null,motor=0,progress=0,tick=-1,spinTime=-2,bounce=-2,jingle=-2;
 const connected=()=>wheels.every(w=>w.in);
 const guide=()=>tip(!connected()?'装上小齿轮':'转动红轮把手');
 guide();
 function step(a){
   for(let i=0;i<wheels.length;i++){
     let w=wheels[i];if(!w.in)break;
     const angle=red.n/w.n*(i%2?-1:1)*a;
     w.a+=angle;
     if(w===last){progress+=angle*(L===2?-1:1);spinTime=time}
   }
   let k=Math.floor(red.a*2);
   if(k!==tick){tick=k;sound('soft')}
 }
 function crank(){
   motor=(T-Math.max(0,progress%T)+T*.05)*last.n/red.n;
   if(!connected())tip('中间还缺齿轮');
   else sound('spin')
 }
 function drop(w,x,y,tap){
   if((tap&&!w.in)||(!tap&&near(x,y,w.x,390,86))){
     w.in=true;sound('click');burst(w.x,390,'#ffe29c',9);
     for(let i=1;i<wheels.length;i++){
       const w=wheels[i],u=wheels[i-1];
       if(!w.in)break;
       w.a=P/w.n-u.a*u.n/w.n
     }
   }else{w.in=false;progress=0;sound('soft')}
   motor=0;guide()
 }
 function find(x,y){
   if(near(x,y,red.x+cos(red.a)*red.r*.65,321+sin(red.a)*red.r*.65*tilt,35))return 'lever';
   if(x<196&&y<315)return 'mouse';
   if(x>598&&y<365)return 'ride';
   for(const w of wheels){
    if(near(x,y/tilt,w.in?w.x:w.h,(w.in?390:204)/tilt,w.r+15))return !w.h||!L?'lever':w
   }
   return wheels.find(w=>!w.in&&near(x,y/tilt,w.x,390/tilt,w.r+10))
 }
 const offset=(x,y)=>Math.atan2((y-390+(drag?.handle?69:0))/tilt,x-red.x)
 return {
   focus:(x,y)=>!!find(x,y),
   down(x,y){
     let hit=find(x,y);if(!hit)return;
     if(hit==='mouse'){bounce=time;sound('chirp');burst(115,171,'#fff1ab',6);return}
     if(hit==='ride'){jingle=time;sound('spark');burst(last.x,141,'#ffda6b',16);if(connected())crank();else guide();return}
     motor=0;drag={x,y,hit,sx:x,sy:y,moved:false,handle:y<350};drag.angle=offset(x,y)
   },
   move(x,y){
     if(!drag)return
     if(dist(x,y,drag.sx,drag.sy)>7)drag.moved=true;
     if(drag.hit==='lever'&&drag.moved){
       let a=offset(x,y),delta=a-drag.angle;step(Math.atan2(sin(delta),cos(delta)));drag.angle=a;
       if(connected()&&!won)tip('让木马转一圈')
     }
     drag.x=x;drag.y=y;
   },
   up(x,y){
     if(!drag)return;
     this.move(x,y);
     const {hit,moved}=drag;drag=null;
     if(hit==='lever'){if(!moved)crank();else guide()}
     else drop(hit,x,y,!moved)
   },cancel(){drag=null;motor=0},
   draw(t,dt){
     if(motor>0){
       let da=Math.min(motor,dt*4.5);step(da);motor-=da;
       if(!motor&&!connected())guide()
     }
     const move=t-spinTime<.17;
     if(abs(progress)>=T-.015&&!won){jingle=t;win('木马开动啦！')}
     shadow(113,357,93,15);art('mouse',115,238-jumping(bounce,t)+Math.sin(3*t)*1.7,209,241)
     for(let k=0;k<10;k++)insect(t,90+78*k,110+45*sin(k*42),k)
     for(let w of wheels)if(!w.in||drag?.hit===w){dotted(w.x,390,w.r,tone[w.k][0]);rivet(w.x,390,15)}
     for(let w of wheels)if(!w.in){
       let x=w.h,r=w.r*.74;
       shadow(x,293,r+10,11,.34);
       rr(x-r,215,2*r,77,15,grad(x-r,0,x+r,0,'#753115','#d6853c','#ad5024','#55200b'),'#71341a',2);
       grain(x-r+3,227,2*r-6,56,33);
       for(let i of [-1,1])rivet(x+i*(r-14),275,4.2);
       oval(x,218,r,26,'#713514','#efb875',3)
     }
     for(let w of wheels)if(drag?.hit!==w||!drag.moved)wheel(w,w.in?w.x:w.h,w.in?390:204);
     carousel(last.x,382-jumping(jingle,t)*.31,last.a,t,move)
     if(!won&&abs(progress)>.01){c.beginPath();c.ellipse(last.x,390,last.r*.88,last.r*.88*tilt,0,0,clamp(abs(progress)/T,0,1)*P);fill(null,'#fff3aa',4)}
     if(drag?.hit?.h&&drag.moved)wheel(drag.hit,drag.x,drag.y-8)
     if(!won&&!drag&&motor<=0){
       let w=wheels.find(w=>!w.in);
       if(w)ring(w.h,204,35,w.x,390)
       else ring(red.x+cos(red.a)*red.r*.65,321+sin(red.a)*red.r*.65*tilt,32)
     }
   }
 }
};

// Starlight lab. Parts only connect to their matching low-voltage sockets.
function wire(x1,y1,x2,y2,col,lit,direction=1){
 let dx=x2-x1;
 const red=col===1;
 const layers=[['#351f1847',17,5],[red?'#782015':'#12234e',14,1],[red?'#d74019':'#194ba2',11,0],[red?'#ff8054':'#598dea',3,-3]];
 const base=()=>{c.beginPath();c.moveTo(x1,y1);c.bezierCurveTo(x1+dx*.13,y1+61,x2-dx*.25,y2+21,x2,y2)};
 c.save();c.lineCap='round';
 for(const [color,width,y] of layers){
   c.save();c.translate(0,y);base();fill(null,color,width);c.restore()
 }
 if(lit){c.setLineDash([7,19]);c.lineDashOffset=-direction*time*62;base();fill(null,'#ffeb9a',3)}
 c.restore()
}
function contact(x,y,filled){
 oval(x,y+3,15,14,'#623113');
 oval(x,y,15,14,brass(x,0,18),'#98572a',1);
 oval(x,y,9,8,'#3b1d11','#f8d392',2);
 if(filled)rivet(x,y,10)
}
function switchBox(depressed){
 shadow(500,378,98,18);
 rr(405,322,190,53,12,grad(420,324,420,380,'#d87741','#9d391c','#60220d'),'#65290e',3);
 rr(406,299,188,54,11,grad(440,301,487,355,'#ffd18c','#cb5e33','#e4864c'),'#8a401f',2);
 grain(417,307,168,34,25);rivet(423,323);rivet(578,323);
 oval(500,330,58,26,'#55341e');oval(500,323,58,26,brass(500,0,58));oval(500,318,49,20,'#862712');
 const top=289+22*depressed;
 rr(456,top,88,323-top,10,grad(456,0,544,0,'#8a240e','#f9592f','#b72c15','#741c0b'));
 oval(500,top,44,19,grad(488,top-21,515,top+14,'#ffd080','#ff613b','#e73518'),'#982910',2);
 oval(491,top-7,20,4,'#fff9c298');
 rr(453,348,94,26,8,'#41291f','#824129',2);
 line(462,363,490,353+10*depressed,'#ffd57c',6);line(510,363,539,363,'#fabe51',6);
 line(490,353+10*depressed,511,353+10*depressed,'#ffeda3',4)
}
function battery(){
 shadow(218,382,116,21);
 rr(100,288,239,97,14,grad(101,288,121,391,'#e9a859','#8c421d','#6f2d15'),'#491f12',3);grain(112,353,210,27,21);
 rr(105,285,229,73,15,'#6e3116','#c87b35',5);
 rr(127,288,187,62,11,grad(0,289,0,349,'#0a172e','#466996','#172843','#060d18'),'#362010');
 rr(270,289,46,60,8,grad(0,291,0,344,'#82420c','#fff7af','#eb9c21','#6b330b'));
 for(let x of [112,315])rr(x,297,10,42,4,brass(x+5,0,7));
 line(157,319,174,319,'#ffe3a1',4);line(283,319,301,319,'#66321e',4);line(292,310,292,327,'#66321e',4)
}
function jumper(x,y,id,checked){
 let metal=id===1;
 at(x,y,0,()=>{
   shadow(0,15,62,14);
   rr(-55,-17,110,41,9,metal?'#924d1b':'#295068','#592a14',2);
   rr(-55,-20,110,36,9,metal?grad(-50,-15,50,3,'#b86628','#ffd8a2','#cc7939','#fff3cb','#de8d49'):grad(0,-20,0,18,'#92effc','#51b6d8','#2685a8'),'#6b4826',1.8);
   if(metal) {
    line(-42,-15,44,-15,'#fff3b4',2);rivet(-38,0,6);rivet(38,0,6);
    line(-12,7,2,-13,'#fff3db97',5);line(0,7,13,-13,'#fff3dbb0',3)
   }else{
    for(let i=-3;i<=3;i++)line(i*10,-7,i*10,6,'#12759388',4)
   }
   if(checked){oval(45,-17,12,12,'#368461','#fff4c9');line(39,-17,44,-12,'#fffcd9',3);line(44,-12,51,-21,'#fffcd9',3)}
 })
}
games[19]=function(L){
 let downAt=-1,sw=false,connected=L!==1,bridge=0,seen=0,drag=null,bounce=-2,brightness=0,switchDepth=0,goalAt=null,releaseAt=0;
 const lamp=()=>connected&&sw&&(L!==2||bridge===1);
 const seats=[null,[410,145],[544,145]];
 function evaluate(){
  if(lamp())burst(775,200,'#fff1a6',8);
  if(L===2&&sw&&bridge)seen|=bridge;
  if(lamp()&&(L!==2||seen===3)){
   if(!goalAt)goalAt=time+.62;
   tip('星星亮了！')
  }else{
   goalAt=null;
   if(!connected)tip('接好蓝线');
   else if(L===2&&(!bridge||sw)){
    if(!bridge)tip('放一块小桥');
    else if(!seen||seen===1)tip('再试塑料片');
    else tip('试试金属片')
   }else tip('按红开关')
  }
 }
 function find(x,y){
  if(near(x,y,500,314,71))return 'switch';
  if(L===1&&(near(x,y,201,380,41)||!connected&&near(x,y,325,440,45)||x>259&&x<630&&abs(y-448)<32))return 'plug';
  if(L===2){
    for(let i=1;i<=2;i++)if(near(x,y,...seats[i],65))return i;
    if(bridge&&abs(x-500)<83&&abs(y-433)<41)return bridge;
  }
  if(x<318&&y<280)return 'friend';
  if(x>650&&y<375)return 'lamp';
  if(x<350&&y>280&&y<392)return 'battery'
 }
 evaluate();
 return {
   focus:(x,y)=>!!find(x,y),
   down(x,y){
    let id=find(x,y);
    if(id==='switch'){
     sw=!L||!sw;downAt=time;releaseAt=0;sound('click');evaluate()
    }else if(id==='plug'||typeof id==='number'){
     drag={id,x,y,sx:x,sy:y,moved:false,was:bridge};
     if(id==='plug'){drag.old=connected;connected=false}
     if(id===bridge)bridge=0;
     sound('tap')
    }else if(id==='friend'){
     bounce=time;sound('chirp');burst(211,156,'#fff4bc',9)
    }else if(id==='lamp'||id==='battery'){
     if(lamp())burst(777,185,'#fff680',18);
     else burst(id==='lamp'?775:247,id==='lamp'?225:312,'#c4dedf',7);
     sound('soft');evaluate()
    }
   },
   move(x,y){if(drag){drag.x=x;drag.y=y;if(dist(x,y,drag.sx,drag.sy)>8)drag.moved=true}},
   up(x,y){
     if(downAt>=0){
       if(!L)releaseAt=Math.max(time+.01,downAt+.43);
       downAt=-1
     }
     if(!drag)return;
     this.move(x,y);
     if(drag.id==='plug'){
       connected=drag.moved?near(x,y,201,380,71):!drag.old;
       if(connected){burst(201,380,'#89d9ff',6);sound('click')}
     }else{
       if(drag.moved)bridge=near(x,y,500,433,92)?drag.id:bridge;
       else bridge=drag.was===drag.id&&drag.sy>300?0:drag.id;
       sound('drop')
     }
     drag=null;evaluate()
   },
   cancel(){
    if(drag){if(drag.id==='plug')connected=drag.old;bridge=drag.was}
    if(!L){sw=false;releaseAt=0}
    drag=null;downAt=-1;evaluate()
   },
   draw(t,dt){
    if(releaseAt&&t>=releaseAt){sw=false;releaseAt=0}
    const lit=lamp();
    if(goalAt&&t>=goalAt&&!won&&(!L||lit))win(L===2?'铜片能导电！':L?'星星亮了！':'开关控制灯！');
    brightness+=((lit?1:0)-brightness)*(1-Math.exp(-dt*10));
    switchDepth+=((sw?1:0)-switchDepth)*(1-Math.exp(-dt*20));
    for(let i=0;i<19;i++)insect(t,40+i*51,142+sin(i*2)*47,i)
    art('hedgehog',180,219-jumping(bounce,t)+sin(t*2)*1.75,230,264)
    shadow(489,481,424,41,.61);
    rr(58,286,845,214,43,grad(90,418,857,455,'#6b3316','#d18242','#8b5125','#572813'),'#301809',4);
    rr(57,258,846,213,38,grad(80,265,333,501,'#e19950','#ffda99','#f0b570'),'#894921',3);
    rr(64,265,832,199,32,null,'#fff1b374',3);grain(86,270,781,193,120);
    for(let x of [85,875])for(let y of [284,445])rivet(x,y,6)
    wire(319,319,422,320,1,lit);wire(572,319,786,321,1,lit);
    let plug=drag?.id==='plug'?[drag.x,drag.y]:connected?[201,380]:[325,440];
    if(L===2){
      wire(781,362,541,433,0,lit);
      wire(201,380,459,433,0,lit,-1);
      rr(438,408,124,51,11,'#7d4b29','#ffe7a8',2);
      rr(443,413,114,39,9,'#4c2f20');contact(459,433,true);contact(541,433,true);
      for(let j=1;j<=2;j++){
        const s=seats[j];
        rr(s[0]-63,s[1]-31,126,72,14,'#2518077d','#e1c88a91',2);
        label(j===1?'铜片':'塑料片',s[0],209,19,'#fff6dd');
        if(bridge!==j&&drag?.id!==j)jumper(...s,j,seen&j)
      }
      if(bridge)jumper(500,433,bridge,seen&bridge);
    }else{
      const [a,b]=plug;
      c.save();c.lineCap='round';
      for(let [k,w,j] of [['#3714066e',19,5],['#0b2852',16,0],['#235fbd',12,0],['#79b5ef',3,-3]]){
        c.beginPath();c.moveTo(783,358+j);c.bezierCurveTo(804,465+j,719,433+j,536,441+j);c.bezierCurveTo(347,448+j,a,459+j,a,b+j);fill(null,k,w)
      }
      if(lit){c.setLineDash([7,19]);c.lineDashOffset=-t*62;fill(null,'#fffca1',3)}
      c.restore()
    }
    battery();contact(201,380,connected);
    if(!connected){dotted(201,380,25,'#fff5a6');let [x,y]=plug;
      rr(x-14,y-4,28,24,6,grad(x-14,y,x+14,y,'#2558af','#75c6fb','#153e85'),'#16385b');
      rr(x-5,y-20,10,20,3,brass(x,0,6));
    }
    switchBox(switchDepth);
    shadow(777,372,86,18);
    c.save();c.filter='brightness('+(.50+brightness*.63)+')';art('starLamp',777,240,199,268);c.restore();
    contact(781,359,true);
    if(brightness>.005){
      c.save();c.globalAlpha=brightness*.78;c.globalCompositeOperation='lighter';
      glow(779,205,213,'#ffe07d');glow(781,206,108,'#fffbb1');
      glow(765,390,116,'#ffd07090');c.restore()
    }
    if(drag&&typeof drag.id==='number')jumper(drag.x,drag.y,drag.id,seen&drag.id);
    if(!drag&&!won&&!goalAt){
      if(!connected)ring(325,440,28,201,380);
      else if(L===2&&(!bridge||sw)){let j=seen===1?2:1;ring(...seats[j],33,500,433)}
      else ring(500,296,33)
    }
   }
 }
}



// Cave: intersect a unit ray with finite mirror bars, circular walls and the flower.
function reflectPath(mirrors,rock,target){
 let x=196,y=330,a=0,segments=[],bounces=[];
 for(let bounce=0;bounce<5;bounce++){
   const dx=cos(a),dy=sin(a);
   let hit=Math.min(dx>0?(943-x)/dx:dx<0?(19-x)/dx:1e6,dy>0?(508-y)/dy:dy<0?(85-y)/dy:1e6),what='wall';
   function circle(obj,name){
    if(!obj)return;
    let u=obj.x-x,v=obj.y-y,d=u*dx+v*dy,h=obj.r**2-(u*dy-v*dx)**2;
    if(h<0)return;
    let nearest=d-Math.sqrt(h);
    if(nearest>.5&&nearest<hit){hit=nearest;what=name}
   }
   circle(rock,'rock');circle(target,'goal')
   for(const m of mirrors){
     const ux=cos(m.a),uy=sin(m.a),den=dx*uy-dy*ux;
     if(abs(den)<1e-6)continue
     const l=((m.x-x)*uy-(m.y-y)*ux)/den,w=((m.x-x)*dy-(m.y-y)*dx)/den;
     if(l>.5&&l<hit&&abs(w)<=m.r){hit=l;what=m}
   }
   let nx=x+hit*dx,ny=y+hit*dy;
   segments.push({x,y,nx,ny,what});
   if(typeof what==='string')break;
   bounces.push(what);
   x=nx;y=ny;a=2*what.a-a;
 }
 return {segments,bounces,end:segments.at(-1)}
}
function shadeRock(o){
 const {x,y,r}=o;
 at(x,y,0,()=>{
   c.save();
   for(let i=0;i<2;i++){
    const u=(i?1:-1)*r*.42;
    c.beginPath();c.moveTo(u-7,-y);c.bezierCurveTo(u+22,-y*.68,u-22,-r*1.92,u,-r+10);fill(null,'#132811',5);
    c.beginPath();c.moveTo(u-8,-y);c.bezierCurveTo(u+21,-y*.68,u-23,-r*1.92,u,-r+10);fill(null,'#6f8136',2);
    for(let j=0;j<5;j++){
     const cy=-r-18-j*22;
     if(cy< -y+6)continue;
     at(u+sin(j*3)*4,cy,(j%2)?.41:-.62,()=>{oval(0,0,4.3,8.6,grad(-5,0,3,0,'#22431b','#798f42'),'#2c441c',.8)})
    }
   }
   c.restore();
   oval(0,5,r+2,r+2,'#12262f91');
   oval(0,0,r,r,radial(-27,-29,r*1.7,'#8caaaa','#446774','#122e40'),'#1e3741',2);
   c.save();c.beginPath();c.arc(0,0,r,0,T);c.clip();
   for(let j=0;j<5;j++){
     let z=-1.9+j*1.15,w=z+.76;
     c.beginPath();c.moveTo(-14+j*3,-8+15*sin(j*2));c.lineTo(r*1.1*cos(z),r*1.1*sin(z));c.lineTo(r*1.1*cos(w),r*1.1*sin(w));fill(j%2?'#64939832':'#1127393b')
   }
   for(let j=0;j<130;j++){
     let a=cos(j*131)*r,b=sin(j*57)*r;
     oval(a,b,1+j%4,2,b<-21?j%3?'#48611e':'#9ea538':'#c8e6da23')
   }
   c.restore()
 })
}
function sunFlower(x,y,t,glowing){
 at(x,y,0,()=>{
   glow(0,0,glowing?109:65,glowing?'#fffbc7':'#ffca822c')
   for(let j=0;j<5;j++)at(0,0,T*j/5,()=>{
     const d=glowing?33+sin(t*6)*2:28+sin(t*2)*1.5;
     oval(0,-d,18,27,grad(0,-57,0,-10,...(glowing?['#fffbd0','#ffff7d','#f4ad18']:['#f8e4b5','#e19338','#8e421b'])),glowing?'#fff5ad':'#76421c',3);
     line(-3,-d-17,-3,-d-10,'#fff9d597',3)
   })
   oval(0,0,21,21,radial(-4,-8,28,glowing?'#fff':'#ffe594',glowing?'#fff367':'#8c4119','#481d0a'),'#ffdc86',3);
   if(glowing)glow(0,0,49,'#ffffea')
 })
}
function renderMirror(m){
 const {x,y,r,a}=m;
 if(y>250){
   shadow(x,464,69,12);
   rr(x-60,444,120,23,10,brass(x,0,62),'#633313',2);oval(x,446,59,13,grad(x,431,x,460,'#bd7c38','#edbd77','#a35a23'),'#593318',2);
   rr(x-9,y,18,449-y,8,brass(x,0,11),'#673614')
 }else{
   oval(x,y,27,27,'#263b46','#b5804b',4)
 }
 at(x,y,a,()=>{
    rr(-r,-9,2*r,22,8,grad(0,-9,0,13,'#fff2c0','#c7883d','#783519'),'#573414');
    rr(-r+1,-9,2*r-2,13,6,grad(-r,0,r,0,'#648b9d','#d6f6ff','#fff','#91b8c6','#fff4cd'),'#f8faf0',1.5);
    rivet(0,12,11);
    for(const sign of [-1,1]){rivet(sign*(r-4),1,10);oval(sign*(r-4),1,4,4,'#fdfcd6')}
 })
}
games[20]=function(L){
 const main={x:[490,365,360][L],y:330,a:-P/6,r:82};
 const alt={x:360,y:151,a:-P/6,r:66};
 const mirrors=L===2?[main,alt]:[main];
 const target={x:[490,578,744][L],y:[148,148,151][L],r:22};
 const rock=L===1?{x:447,y:246,r:54}:L===2?{x:562,y:245,r:61}:null;
 let drag=null,goalX=main.x,light=true,bounce=-2,hitTime=0,last=null,previousEnd=null,flash=-2;
 const trace=()=>reflectPath(mirrors,rock,target);
 function guide(){
   if(!light){tip('点亮手电筒');return}
   if(L===1&&goalX!==578){tip('移动镜座绕过石头');return}
   if(L===2){tip(trace().bounces.includes(alt)?'再转第二面镜子':'先照到上面的镜子');return}
   tip('转镜子，照亮花心')
 }
 const marker=()=>{let end=trace().end;previousEnd={x:end.nx,y:end.ny,t:time}};
 // Mirror ends are interchangeable. Pick the orientation closest to the previous one.
 const normal=(a,old)=>a+P*Math.round((old-a)/P)
 function find(x,y){
   if(near(x,y,147,369,108)&&x<239)return 'torch';
   if(L===1&&[365,578].some(u=>abs(x-u)<76&&abs(y-451)<36))return 'base';
   for(let m of mirrors)if(near(x,y,m.x,m.y,m.r+21))return m;
   if(near(x,y,target.x,target.y,57))return 'bloom';
   if(x>691&&y>251)return 'friend';
   if(rock&&near(x,y,rock.x,rock.y,rock.r))return 'stone'
 }
 guide();
 return {
   focus:(x,y)=>!!find(x,y),
   down(x,y){
     let hit=find(x,y);if(!hit)return;
     if(hit==='friend'){bounce=time;sound('chirp');burst(820,297,'#ffd982',9);guide();return}
     if(hit==='bloom'){flash=time;burst(target.x,target.y,'#ffe681',10);sound('spark');guide();return}
     if(hit==='torch'){light=!light;hitTime=0;sound('click');guide();return}
     if(hit==='stone'){burst(x,y,'#b5e4ba',4);tip('光穿不过石头');sound('tap');return}
     marker();drag={hit,x,y,xa:main.x,orig:hit.a,move:false};sound('tap')
   },
   move(x,y){
     if(!drag)return;
     const m=drag.hit;
     if(dist(drag.x,drag.y,x,y)>6)drag.move=true;
     if(!drag.move)return;
     if(m==='base'){main.x=clamp(drag.xa+(x-drag.x),365,578);return}
     if(dist(x,y,m.x,m.y)<18)return;
     let a=normal(Math.atan2(y-m.y,x-m.x),m.a);
     m.a=clamp(a,-P*.48,-P*.025);
     if(abs(m.a+P/4)<.083)m.a=-P/4;
     if(!won)guide()
   },
   up(x,y){
     if(!drag)return;
     this.move(x,y);
     const m=drag.hit;
     if(m==='base'){
      if(!drag.move)goalX=abs(x-main.x)>88?(x<470?365:578):goalX===365?578:365;
      else goalX=main.x<470?365:578;
      sound('drop')
     }else if(!drag.move){
       m.a=m.a<=-P*.41?-P/12:m.a-P/12;
       if(abs(m.a+P/4)<.085)m.a=-P/4;
       sound('click')
     }
     drag=null;if(!won)guide()
   },cancel(){if(drag?.hit==='base')main.x=goalX;else if(drag)drag.hit.a=drag.orig;drag=null;guide()},
   draw(t,dt){
    if(drag?.hit!=='base'){main.x+=(goalX-main.x)*(1-Math.exp(-dt*14));if(abs(goalX-main.x)<.2)main.x=goalX}
    let p=trace(),end=p.end;
    const hit=light&&end.what==='goal'&&p.bounces.length===mirrors.length&&(L!==1||main.x===578);
    if(hit&&last!==true){sound('spark');burst(target.x,target.y,'#fff391',13)}
    last=hit;
    if(hit&&!drag)hitTime+=dt;else hitTime=0;
    if(hitTime>.7&&!won)win('花开啦！')
    if(!won&&L===2&&!drag&&light&&p.bounces.includes(alt)&&!hit)tip('再转第二面镜子')
    for(let i=0;i<24;i++)insect(t,47+i*39,130+sin(i*12.761)*51,i)
    shadow(815,470,104,19);art('mole',811,355-jumping(bounce,t)+sin(t*2)*1.55,202,237)
    shadow(119,482,84,16);art('torch',119,387,169,201)
    if(L===1){
      line(360,451,581,451,'#362216',17);line(360,451,581,451,'#e0a04e',4);
      for(let n of [365,578])dotted(n,449,47,'#fff7c6')
    }
    if(rock)shadeRock(rock)
    for(const m of mirrors)renderMirror(m)
    if(previousEnd&&t-previousEnd.t<2.4){
     c.save();c.globalAlpha=(2.4-t+previousEnd.t)*.3;oval(previousEnd.x,previousEnd.y,9,9,null,'#fff6aa',2);c.restore()
    }
    if(light){
      c.save();c.globalCompositeOperation='lighter';
      glow(198,330,64,'#ffae3f')
      for(let seg of p.segments){
       for(const [color,w] of [['#fb73150c',32],['#ff9c2d16',19],['#ff982c44',11],['#ff9d34af',6],['#ffedb8',2.7]])line(seg.x,seg.y,seg.nx,seg.ny,color,w);
       glow(seg.nx,seg.ny,27,'#fff5ac')
       let f=t*1.6%1;glow(seg.x+f*(seg.nx-seg.x),seg.y+f*(seg.ny-seg.y),8)
      }
      c.restore()
    }
    sunFlower(target.x,target.y,t,hit||t-flash<.3)
    if(!hit&&!drag&&!won){
     if(!light)ring(125,330,31)
     else if(L===1&&goalX===365)ring(365,451,29,578,451)
     else{
       let m=p.bounces.includes(alt)?alt:main;
       ring(m.x+cos(m.a)*m.r,m.y+sin(m.a)*m.r,24,m.x+.707*m.r,m.y-.707*m.r)
     }
    }
   }
 }
}
})();

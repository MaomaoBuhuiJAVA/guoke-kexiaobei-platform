// 枫叶坡道、松林跷跷板与纸艺桥共用木结构、接触影和车轮画法。
;(()=>{
const brown='#643220',ink='#592e24',cream='#fff1b6';
function poly(col,pts){
 c.fillStyle=col;c.beginPath();
 for(let i=0;i<pts.length;i++)c[i?'lineTo':'moveTo'](ir(pts[i][0]),ir(pts[i][1]));
 c.closePath();c.fill()
}
function beam(x,y,w,h){
 tag(x,y,w,h,2,ink);box(x+2,y+2,w-4,h-4,'#ad5e35');
 box(x+2,y+2,w-6,h-6,'#d48747');box(x+2,y+2,w-6,2,'#ffd789');
 box(x+3,y+3,2,h-8,'#f5af63');
 for(let j=0;j<w/17;j++){
   const dx=5+j*17;box(x+dx,y+4+j%4,Math.min(8,w-dx-3),1,'#f7ad62');
   box(x+dx-2,y+h-6-j%3,Math.min(12,w-dx-2),1,'#bb683b')
 }
}
function arrow(x,y,t){
 let dy=lowMotion?0:3*Math.sin(t*4);
 local(x,y+dy,1,()=>{
   for(const [a,b,col] of [[11,1,brown],[8,-1,'#ffd538']]){
     poly(col,[[-a,-a/2+b],[a,-a/2+b],[0,a/2+b]]);
   }
   box(-7,-5,15,2,'#fff7a4');
 })
}
function confetti(t,n,colors){
 if(lowMotion)return;
 for(let i=0;i<n;i++){
   const u=(t*(.095+(i%7)*.013)+.63*i)%1;
   const x=(i*251+u*74+Math.cos(i+t*1.6)*11)%655-9;
   const y=u*290;
   local(x,y,1,()=>{c.rotate(i+t*1.1);const col=colors[i%colors.length];box(-3,-1,6,2,col);box(-2,-2,3,4,col);box(-2,-1,3,1,'#ffebb5c9')})
 }
}
function car(x,y,angle,s,shade=0,roll=null){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
 disc(0,0,39,3,'#622d206e');
 if(shade){c.save();c.filter='hue-rotate('+shade+'deg)'}
 cut('car',0,-25,84,52);
 if(shade)c.restore();
 if(roll!==null&& !lowMotion){
  for(let wx of [-24,25]){
   local(wx,-10,1,()=>{
    c.rotate(roll/10);
    disc(0,0,5,5,'#766354');disc(0,0,4,4,'#edd6a1');box(-2,-4,2,2,'#fffbea');box(-1,-1,2,2,'#a58961')
   })
  }
 }
 c.restore()
}

island[4]=function(L){
 const base=242, origin=58, foot=285, finish=482, patch=307;
 const drop=[76,87,96],lengths=[0,62,124];
 let choice=[0,1,1][L],mode='ready',age=0,marker=null,drag=null,index=0;
 let track,ride,carPos,mat,height;
 const fixedHeight=L!==2;
 function ramp(x){
  const p=clamp((x-origin)/(foot-origin),0,1);
  return x<origin?base-height+(x-origin)*height*pi/(2*(foot-origin)):base-height*(1-Math.sin(p*pi/2))
 }
 function tilt(x){return Math.atan2(ramp(x+16)-ramp(x-16),32)}
 // 单位质量可用能量 = 下降高度减去滚动阻力做功；按分段速度积分行驶时间。
 function rebuild(){
   mat=fixedHeight?lengths[choice]:0;
   height=fixedHeight?drop[L+1]:drop[choice];
   track=[];ride=[];index=0;
   for(let x=0;x<=640;x+=2)track.push([x,ramp(x)]);
   const energy=x=>ramp(x)-ramp(origin)-.18*(x-origin)-.175*clamp(x-patch,0,mat);
   let lastV=0;
   for(let k=origin;k<=596;k+=2){
     const prev=ride[ride.length-1],e=energy(k);
     let x=k;
     if(e<0&&prev){const before=energy(k-2);x=k-2+2*before/(before-e)}
     let v=Math.sqrt(2*1250*Math.max(0,e)),y=ramp(x);
     let t=prev?prev.t+2*Math.hypot(x-prev.x,y-prev.y)/(v+lastV):0;
     ride.push({x,y,t});lastV=v;if(e<0)break
   }
   carPos=ride[0]
 }
 const init=['试试铺毛毡，让车停进车库！','坡更高了，毛毡要多长？','收起毛毡，换个坡高试试！'];
 say(init[L]);rebuild();
 function select(i){
   if(mode==='roll'||mode==='won')return;
   choice=i;mode='ready';rebuild();say(fixedHeight?'铺好路，点小车出发！':'坡高变了，小车会停在哪儿？')
 }
 function launch(){
   if(mode==='roll'||mode==='won')return;
   drag=null;age=0;index=0;carPos=ride[0];mode='roll';say('看看小车停在哪里。')
 }
 function update(dt){
   if(mode!=='roll')return;
   age+=dt;
   while(index+1<ride.length&&ride[index+1].t<=age)index++;
   let a=ride[index],b=ride[index+1];
   if(b){
     let f=(age-a.t)/(b.t-a.t);
     carPos={x:a.x+f*(b.x-a.x),y:a.y+f*(b.y-a.y)};
     return
   }
   carPos=a;
   if(Math.abs(a.x-finish)<=30){
     mode='won';win(['停好啦！毛毡让车慢下来。','坡高了，这次要多铺一点。','起点低一点，车就跑得近。'][L])
   }else{
     mode='miss';marker=a.x;effect('land');
     say(fixedHeight?(a.x<finish?'还没到，毛毡铺短一点。':'冲过啦！多铺一点毛毡。'):(a.x<finish?'还没到，把起点升高一点。':'冲过啦！把起点降低一点。'))
   }
 }
 function scene(t){
   confetti(t,10,['#de5536','#ffbb34','#dc3e21']);
   // 空心木架。轨道本身、停车区与轮印都按同一水平坐标绘制。
   for(let x=18;x<600;x+=83){
     let y=ramp(x),h=277-y;
     disc(x,277,23,3,'#46282055');
     if(h>50){
       path([[x,271],[x+74,ramp(x+74)+8]],brown,12);
       path([[x,270],[x+74,ramp(x+74)+7]],'#c07a42',8);
       path([[x,267],[x+74,ramp(x+74)+4]],'#ffbd64',2)
     }
     beam(x-9,y,18,h);nail(x,267)
   }
   cut('garage',522,base-58,161,130);
   for(const [off,col,line] of [[11,ink,16],[10,'#b66637',14],[7,'#d68848',12],[2,brown,8],[2,'#efb362',5],[0,'#fff0a5',2]]){
     path(track.map(([x,y])=>[x,y+off]),col,line)
   }
   for(let x=12;x<640;x+=29){
     let y=ramp(x);
     path([[x,y+6],[x-3,y+14]],'#a65330',1);box(x+2,y+9,14,1,'#ed9e55');box(x+8,y+11,13,1,'#c37138')
   }
   box(finish-54,base-3,108,8,'#88431e');box(finish-53,base-2,106,5,'#ffda44');
   for(let i=0;i<2;i++){
     let x=finish+(i?1:-1)*51;
     box(x-3,base-5,6,10,cream);box(x-2,base-4,4,8,'#f9ba28');
     if(mode==='won')glint(x,base-15+Math.sin(t*4)*3,5)
   }
   star(finish,base-93,1.62,true);
   if(!fixedHeight&&mode!=='roll'&&mode!=='won')arrow(128,ramp(128)-34,t);
   else{
     c.save();c.setLineDash([5,4]);
     path([[patch,base-5],[patch+124,base-5]],cream,2);c.restore();
     if(mat>0){
       tag(patch,base-7,mat,14,3,'#215343');tag(patch+1,base-6,mat-2,11,2,'#1d9478');box(patch+2,base-6,mat-4,2,'#70dab0');
       for(let i=4;i<mat-4;i+=8)box(patch+i,base+1,4,1,'#fff2af');
     }
     if(mode!=='roll'&&mode!=='won')arrow(patch+(mat||60)-6,base-22,t);
   }
   if(marker!==null){
     const mx=ir(marker);
     box(mx-2,base+5,5,21,'#894127');box(mx,base+5,2,21,'#fff6c4');tag(mx-24,base+21,48,21,4,ink);tag(mx-22,base+23,44,17,3,'#fff3c9');txt('上次',mx,base+31,12,brown)
   }
   const x=carPos.x,y=carPos.y-(mat?5*clamp(Math.min(x-patch,patch+mat-x)/20,0,1):0);
   car(x,y,tilt(x),.99,0,x-origin);
   if(mode==='roll'&&x>foot&&x<patch+mat+32&&mat>0){
    for(let j=0;j<5;j++)disc(x-34-j*5,y-3-((j*2+age*19)%9),2,2,'#ffedb982')
   }
 }
 function adjust(x,y){
   if(fixedHeight)select(clamp(ir((x-patch)/62),0,2));
   else select(clamp(ir((drag.y-y)/28)+drag.choice,0,2))
 }
 return {
   draw(t,dt){update(dt);scene(t)},
   buttons(){
    const locked=mode==='roll'||mode==='won';
    return [...(fixedHeight?['不铺','短毛毡','长毛毡']:['低坡','中坡','高坡']).map((s,i)=>[s,()=>select(i),choice===i,locked]),[mode==='roll'?'行驶中':'放车',launch,false,locked]]
   },
   down(x,y){
    if(mode==='roll'||mode==='won')return;
    if(x>447&&x<602&&y>110&&y<262){launch();return}
    const isCar=Math.abs(x-carPos.x)<58&&Math.abs(y-carPos.y+19)<49;
    if(isCar||fixedHeight&&x>269&&x<454&&y>187||!fixedHeight&&x<230&&y>80)drag={x,y,isCar,moved:false,choice}
   },
   move(x,y){
    if(!drag)return;
    if(Math.hypot(x-drag.x,y-drag.y)>7)drag.moved=true;
    if(drag.moved&&(!drag.isCar||!fixedHeight))adjust(x,y)
   },
   up(x,y){
    if(!drag)return;
    if(drag.isCar&&drag.moved&&x-drag.x>22&&Math.abs(x-drag.x)>Math.abs(y-drag.y))launch();
    else if(!drag.moved){
     if(drag.isCar)launch();else if(fixedHeight)adjust(x,y);else select((choice+1)%3)
    }
    drag=null
   },
   cancel(){drag=null}
 }
}


// 板面变量用离支点的格数表示，距离和重量分别进入力矩。
island[8]=function(L){
 const pivot=214,gap=51,heavy=L?2:1;
 const seats=L===0?[3,1]:L===1?[3,2]:[3,1];

 const mobile=i=>L===2||L===1-i;
 let pull=null,hold=0,finished=false,ghost=[0,0],velocity=0;
 const moment=()=>seats[1]-heavy*seats[0];
 const angle=()=>.16*Math.tanh(moment()*.73);
 let lean=angle();
 const dx=(side,pos=seats[side])=>(side?1:-1)*pos*gap;
 const name=i=>L===0?'右边':i?'小熊':'大熊';
 const prompts=['挪右边的小熊，试着坐平。','大熊有两只小熊重，挪挪它！','两只都能挪，再找一种坐法。'];
 say(prompts[L]);
 function change(i,v){
   if(hold||finished||!mobile(i))return;
   const pos=clamp(v,1,4);
   if(seats[i]!==pos){
    ghost[i]=seats[i];seats[i]=pos;
    say(moment()?'看看哪一头沉下去啦？':'好像平了，点试一试。')
   }
 }
 function check(){
   if(hold||finished)return;
   pull=null;hold=.76;say('松开手，看看板子。')
 }
 function step(dt){
   const goal=angle();
   if(lowMotion)lean=goal;
   else{
    velocity+=(goal-lean)*176*dt;velocity*=Math.exp(-17*dt);lean+=velocity*dt;
    if(Math.abs(goal-lean)<.00035&&Math.abs(velocity)<.005){lean=goal;velocity=0}
   }
   if(!hold)return;
   hold=Math.max(0,hold-dt);
   if(hold)return;
   lean=goal;velocity=0;
   if(moment()===0){
    if(L===2&&seats[0]===1){say('坐平啦！让两只熊坐远点。');return}
    finished=true;win(['一样重，离中间一样远！','大熊靠近中间，坐平了！','两种坐法都能坐平！'][L]);return
   }
   effect('land');
   if(L===0)say(moment()<0?'右边有点高，再往外坐。':'右边沉下去，往里坐。')
   else if(L===1)say(moment()<0?'大熊沉下去，往里坐。':'大熊再往外坐一点。')
   else if(seats[1]<4)say('让小熊坐到最外面试试。');
   else say(moment()<0?'大熊往中间挪一点。':'大熊往外挪一点。')
 }
 function drawAnimal(i,t){
    const x=dx(i),big=heavy===2&&!i;
    const w=big?94:70,h=big?96:72;
    const movable=mobile(i),picked=pull?.i===i;
    const lift=picked?7:finished?4*Math.abs(Math.sin(t*4)):0;
    local(x,-10,1,()=>{
      disc(0,0,w*.49,4,'#7f482e8a');
      tag(-w*.37,-8,w*.74,9,3,'#6b3828');
      tag(-w*.37+1,-8,w*.74-2,6,2,movable?'#2b9785':'#c75c2e');
      box(-w*.30,-7,w*.6,1,'#ffeea6');
      if(!i&&!L)c.scale(-1,1);
      cut(big?'bear':'cub',0,-h/2-4-lift,w,h);
      if(movable&&!hold&&!finished)arrow(0,-h-lift-17,t)
    })
 }
 function scene(t){
   confetti(t,9,['#a8cf43','#fffdb4','#ee943a']);
   disc(320,278,106,9,'#405b356b');disc(320,278,74,5,'#51351c6b');
   // 两枚矮木桩托住一道横梁，铜铆钉提供支点。
   poly(ink,[[246,277],[258,240],[320,207],[382,240],[394,277]]);
   poly('#af6034',[[249,274],[261,242],[320,210],[379,242],[391,274]]);
   poly('#df9140',[[256,272],[267,244],[320,214],[370,244],[382,272]]);
   beam(248,267,144,12);
   path([[51,pivot+1],[589,pivot+1]],'#56381691',3);
   c.save();c.setLineDash([6,7]);path([[51,pivot],[589,pivot]],'#fffbd2',2);c.restore();
   local(320,pivot,1,()=>{
    c.rotate(lean);
    beam(-252,-11,504,25);box(-249,-9,498,4,'#ffcf6c');
    for(let i=0;i<2;i++){
      for(let j=1;j<5;j++){
        const x=dx(i,j);
        disc(x,3,8,8,'#884425');
        disc(x,3,6.5,6.5,j===seats[i]?'#3db99f':ghost[i]===j?'#f38d49':'#ffe7a6');
        txt(String(j),x,3,11,j===seats[i]?'#fffbe8':brown);
        if(j!==seats[i]&&mobile(i)){
          tag(x-15,-16,30,6,2,brown);tag(x-14,-16,28,4,2,'#f9c651')
        }
      }
      drawAnimal(i,t)
    }
   });
   poly(ink,[[320,195],[331,198],[377,276],[262,276],[309,198]]);
   poly('#c47534',[[320,198],[329,201],[371,273],[269,273],[311,201]]);
   poly('#f6ad55',[[317,200],[323,200],[362,271],[272,271],[312,202]]);
   path([[275,267],[313,202],[320,201]],'#ffe497',3);
   for(let j=0;j<3;j++)disc(320,pivot,15-3*j,15-3*j,[brown,'#f7c464','#ba742c'][j]);
   disc(317,pivot-4,4,3,cream);
   tag(300,238,40,25,6,ink);tag(302,240,36,21,4,'#ffeab7');
   txt(moment()===0?'平':'',320,251,15,'#16664a');
   if(moment()){
    let sy=Math.sign(moment());
    path([[310,251-sy*4],[330,251+sy*4]],'#973a20',3);
    disc(310,251-sy*4,3,3,'#9e4929');disc(330,251+sy*4,3,3,'#9e4929')
   }
   if(finished){for(let j of [-1,1])star(320+32*j,152+Math.sin(t*3)*2,1.3)}
 }
 return {
  draw(t,dt){step(dt);scene(t)},
  buttons(){
    const choices=[];
    for(let i=0;i<2;i++)if(mobile(i)){
     const prefix=L===2?name(i):'';
     choices.push([prefix+'往里',()=>change(i,seats[i]-1),false,!!hold||seats[i]===1],[prefix+'往外',()=>change(i,seats[i]+1),false,!!hold||seats[i]===4])
    }
    choices.push([hold?'看一看':'试一试',check,false,!!hold]);return choices
  },
  down(x,y){
    if(Math.abs(x-320)<30&&y>=183&&y<=270){check();return}
    if(hold||finished||Math.abs(x-320)<19||Math.abs(x-320)>270||y<77||y>276)return;
    const i=x>320?1:0;
    if(!mobile(i)){say(L?'这次试着挪大熊。':'试着挪右边的小熊。');return}
    pull={i};change(i,ir(Math.abs((x-320)*Math.cos(lean)+(y-pivot)*Math.sin(lean))/gap))
  },
  move(x,y){if(pull)change(pull.i,ir((pull.i?1:-1)*((x-320)*Math.cos(lean)+(y-pivot)*Math.sin(lean))/gap))},
  up(){pull=null},cancel(){pull=null}
 }
}


// 同一张纸、同一组玩具车、同一跨度。折边越高，纸桥越不容易弯。
// 各挠度和蓝线高度只作关卡演示，并非实物承重数据。
island[9]=function(L){
 const deck=182,threshold=61,span=157,goal=L+1;
 const park=[320,211,429],colors=[0,39,163],heights=[0,11,24];
 let fold=L===2?1:0,amount=0,mode='ready',age=0,ghost=null,drag=null;
 const bendScale=[42,25,10];
 const shape=x=>Math.max(0,1-((x-320)/span)**2);
 const sag=(x,d)=>deck+d*shape(x);
 const slope=(x,d)=>Math.atan((sag(x+15,d)-sag(x-15,d))/30);
 const after=n=>bendScale[fold]*n;
 const hint=['把一辆小车放上纸桥！','怎么才能托住两辆车？','换个折法，托住三辆车！'][L];
 say(hint);
 function select(i){
   if(mode==='load'||mode==='won')return;
   if(amount>0)ghost=after(amount);
   amount=0;mode='ready';age=0;fold=i;
   say(['平铺一张纸，试着加车。','两边折起一点，试着加车。','折边更高了，试着加车。'][i])
 }
 function add(){
   if(mode==='load'||mode==='won')return;
   if(mode==='fail'){select(fold);return}
   drag=null;mode='load';age=0;say('看桥中间弯下去多少。')
 }
 function update(dt){
    if(mode!=='load')return;
    age+=dt;
    if(age<.84)return;
    amount++;
    if(after(amount)>threshold){
      mode='fail';say('碰到水啦，把纸边折高点。');effect('land');return
    }
    if(amount===goal){
      mode='won';win([fold?'折过的纸托住了小车。':'平纸也托住了一辆车。','折起纸边，桥更稳了！','还是一张纸，三辆都托住啦！'][L])
    }else{
      mode='ready';say('稳住啦！再加一辆车。')
    }
 }
 function river(t){
   const edge=deck+threshold+15;
   poly('#176d99',[[246,edge+5],[286,edge-3],[404,edge-2],[452,360],[186,360]]);
   poly('#68d6e6',[[241,edge+2],[288,edge-4],[400,edge-5],[446,360],[188,360]]);
   poly('#3ba7d1',[[241,edge+2],[379,edge+22],[188,360]]);
   poly('#94f1ed',[[395,edge+1],[434,edge+56],[307,edge+21]]);
   c.save();c.setLineDash([7,4]);path([[147,edge],[493,edge]],'#14648f',3);path([[147,edge-1],[493,edge-1]],'#acffff',1);c.restore();
   for(let i=0;i<4;i++)glint(251+i*45,edge+8+(i%2)*11,2+Math.sin(t*4+i));
   for(const x of [112,528]){
     disc(x,269,70,9,'#793e2e5e');
     poly('#83442f',[[x-41,deck+5],[x+48,deck-3],[x+59,deck+4],[x+59,259],[x+40,271],[x-41,271]]);
     poly('#a65f35',[[x+40,deck],[x+56,deck+5],[x+56,258],[x+40,269]]);
     beam(x-46,deck+7,90,81);
     for(let n=0;n<9;n++)box(x-33+n*8,deck+12+(n*31)%29,2,20+(n%3)*4,n%2?'#e39854':'#bf693b');
     tag(x-19,deck+33,36,31,6,'#b2633e');tag(x-18,deck+32,36,30,6,'#f4ad5e');
     star(x,deck+47,1.85)
   }
 }
 function bridge(d,z,back){
   let a=[],b=[],e=[],k=[];
   for(let x=58;x<=582;x+=2){
     const y=sag(x,d);
     a.push([x+6,y-11]);b.push([x+5,y-11-z]);e.push([x-4,y+15]);k.push([x-4,y+15-z])
   }
   if(back){
    poly('#fff2d5',a.concat([...e].reverse()));path(a,'#a46d4d',3);
    if(z){
      poly('#e5d2d0',a.concat([...b].reverse()));path(b,'#966359',3);path(b,'#fffbec',1.5);
      path(a,'#c2a7ad',1.3)
    }
    for(let i=0;i<goal;i++){
     if(i<amount)continue;
     const x=park[i],y=sag(x,d);
     local(x,y,1,()=>{c.rotate(slope(x,d));tag(-34,-5,68,16,3,'#e9c584');box(-31,-3,62,12,'#fffcdd');star(0,2,1)})
    }
    return
   }
   path(e,'#704941',4);path(e,'#fee6c3',2);
   if(z){
    poly('#ecdbd3',e.concat([...k].reverse()));path(k,'#724447',4);path(k,'#fffdef',2);
    for(let i=1;i<e.length-1;i+=6)path([[e[i][0],e[i][1]-3],[e[i+3][0],e[i+3][1]-3]],'#c58c86',1.5)
   }
 }
 function scene(t){
   river(t);
   const moving=mode==='load',progress=moving?clamp(age/.46,0,1):0;
   const addWeight=moving?clamp((age-.45)/.32,0,1):0;
   let d=after(amount+addWeight*(2-addWeight));
   if(ghost!==null){
     const trace=[];
     for(let x=148;x<493;x+=3)trace.push([x,sag(x,ghost)+15]);
     c.save();c.setLineDash([6,5]);path(trace,'#85412d',2.7);path(trace,'#ffedbe',1.1);c.restore()
   }
   bridge(d,heights[fold],true);
   for(let j=0;j<goal;j++){
     let x=park[j],q=j<amount?1:progress*(2-progress);
     const y=sag(x,d);
     const floating=j>=amount&&mode!=='fail'&&mode!=='won';
     if(floating&&j>amount)continue;
     let pos=y+(1-q)*(125-y);
     if(floating&&drag?.car)pos=clamp(drag.y,125,y);
     if(floating&&!moving){
      const h=y-pos;
      c.save();c.setLineDash([4,4]);path([[x,pos+3],[x,y-10]],'#fff6c3',3);c.restore();
      if(h>31)arrow(x,y-20,t)
     }
     car(x,pos,slope(x,d)*q,.91,colors[j])
   }
   bridge(d,heights[fold],false);
   if(mode==='fail'){
    for(let j=-2;j<=2;j++)disc(320+j*16,259+5*Math.sin(t*6+j),4,5,'#66d1f2');
   }
   tag(25,95,107,39,6,'#633826');tag(27,97,103,34,4,'#ffe8a5');
   for(let i=0;i<3;i++){
    if(i<goal)star(47+i*31,114,1.8,i<amount&&!(mode==='fail'&&i===amount-1));
    else disc(47+i*31,114,3,3,'#ce9756')
   }
   if(mode==='ready'&&amount===0&&L>0){
    for(let x of [73,562])arrow(x,deck-26-heights[fold],t)
   }
 }
 return {
  draw(t,dt){update(dt);scene(t)},
  buttons(){
   const locked=mode==='load'||mode==='won';
   return [...['平铺','折低边','折高边'].map((v,i)=>[v,()=>select(i),fold===i,locked]),[mode==='fail'?'收起车':mode==='load'?'放车中':'加一辆',add,false,locked]]
  },
  down(x,y){
    if(mode==='won'||mode==='load')return;
    if(mode==='fail'&&x>130&&x<510&&y>120){select(fold);return}
    if(y<205&&(x<144||x>496))drag={car:false,x,y,fold};
    else if(y>60&&x>133&&x<507)drag={car:true,x,y}
  },
  move(x,y){if(drag?.car)drag.y=y;else if(drag)select(clamp(drag.fold+ir((drag.y-y)/24),0,2))},
  up(x,y){
   if(!drag)return;
   if(drag.car){if(x>118&&x<522)add()}
   else if(Math.abs(y-drag.y)<9)select((drag.fold+1)%3);
   drag=null
  },
  cancel(){drag=null}
 }
}
})();

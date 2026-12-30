// 小贝造物所 · 柠檬庭院、向阳小院、睡莲池塘
;(()=>{
const PI=Math.PI, sin=Math.sin, cos=Math.cos;
const ease=q=>q*q*(3-2*q);
const mix=(a,b,p)=>a+(b-a)*p;
const near=(x,y,a,b,w,h)=>Math.abs(x-a)<w&&Math.abs(y-b)<h;
function shape(points,fill,stroke=null,lw=1){
 c.beginPath(); c.moveTo(...points[0]);
 for(const p of points.slice(1)){
  if(p.length===6)c.bezierCurveTo(...p);
  else if(p.length===4)c.quadraticCurveTo(...p);
  else c.lineTo(...p);
 }
 if(fill){c.closePath();c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}
}
function ball(x,y,r,op=1){
 c.save();c.globalAlpha*=op;
 const g=c.createRadialGradient(x-r*.2,y-r*.22,r*.2,x,y,r);
 g.addColorStop(0,'#ffffff04');g.addColorStop(.74,'#c5f6ff29');g.addColorStop(1,'#dbffffc9');
 oval(x,y,r,r,g,'#bcf5ff96',.7);oval(x-r*.4,y-r*.5,r*.25,r*.15,'#fff');c.restore()
}
function drop(x,y,r){
 shape([[x,y-r*1.45],[x-r*.33,y-r*.68,x-r,y-.15*r,x-r,y+.14*r],[x-r,y+1.45*r,x+r,y+1.45*r,x+r,y+.14*r],[x+r,y-.2*r,x+r*.3,y-r*.78,x,y-r*1.45]],grad(x-r,y-r,x+r*.15,y+r,'#dcffff','#56d5ee','#1d86c9'),'#e8fcff',1.2);
 oval(x-r*.42,y-.04*r,r*.16,r*.3,'#fff')
}

// 石子分别记录归属、运动阶段及其实际浸没比例。
games[15]=function(L){
 const dual=L===1, W=dual?180:224, top=142, bottom=454, init=L===2?254:299, goal=194;
 const jars=(dual?[360,594]:[482]).map(x=>({x,h:init,wave:0}));
 const stones=[[768,372,47,41],[873,379,36,19],[747,463,27,8],[850,463,39,24]].map(([x,y,r,v],k)=>({x,y,X:x,Y:y,k,r,v,jar:null,at:'rest',sx:x,sy:y,rx:x,ry:y,p:0,wet:0,angle:(k-1.4)*.19}));
 let jet=0, held=null, sx=0,sy=0, moved=false, crowBop=0, happy=0,stage=0, sprays=[], lastAction=0, clock=0;
 const startHint=['放颗石子试试','两罐各放一颗','水面升到黄线'][L];
 const spread=s=>s.r*.73;
 tip(startHint);
 function contents(j){return stones.filter(s=>s.jar===j)}
 function delta(s){return s.v*(224/W)**2}
 function surface(j){return init-contents(j).reduce((sum,s)=>sum+s.wet*delta(s),0)}
 function target(){
   if(L===0)return contents(jars[0]).length>0;
   if(dual){
     const [a,b]=jars.map(contents);
     return a.length===1&&b.length===1&&Math.abs(a[0].r-b[0].r)>5
   }
   return Math.abs(surface(jars[0])-goal)<5
 }
 // Only four pebbles: find a working pair once and guide out of dead ends.
 const pair=L===2?stones.flatMap((s,i)=>stones.slice(i+1).map(a=>[s,a]))
   .find(([a,b])=>Math.abs(init-goal-delta(a)-delta(b))<5):null;
 const excess=j=>pair&&contents(j).find(s=>!pair.includes(s));
 function updateLook(){
  if(won)return;
  if(!jars.some(j=>contents(j).length))tip(startHint);
  else if(dual){
   const f=jars.filter(j=>contents(j).length);
   tip(f.length===1?'另一罐换个大小':target()?'比比两边水面':'点石头，换个大小')
  }else if(L===2){
   const dh=surface(jars[0])-goal;
   tip(dh<=-5?'太高了，取一颗':excess(jars[0])?'换颗石子试试':dh>=5?'再加一颗':'刚刚好！')
  }
 }
 function splash(j,x,r){
   j.wave=1;
   for(let i=0;i<10;i++)sprays.push({x,y:j.h,vx:(Math.random()-.5)*220,vy:-70-Math.random()*130,R:r*(.05+.045*Math.random()),life:.56});
   sound('drop')
 }
 function migrate(s,x,y,mode){s.sx=s.x;s.sy=s.y;s.rx=x;s.ry=y;s.p=0;s.at=mode}
 function takeBack(s){
   if(s.jar){
     const j=s.jar;j.wave=.75;s.wet=0;s.jar=null;
     // Re-seat remaining stones from the bottom up when their support is removed.
     const below=[];
     for(const a of contents(j).sort((u,v)=>v.y-u.y)){
       a.landing=landingY(a,a.x,below);below.push(a)
     }
   }
   migrate(s,s.X,s.Y,'back');sound('pop')
 }
 function landingY(s,x,below){
   let y=bottom-11-spread(s);
   for(const a of below){
     let dx=Math.abs(a.x-x),w=(a.r+s.r)*.95;
     if(dx<w)y=Math.min(y,a.landing-Math.sqrt(w*w-dx*dx)*.695)
   }
   return y
 }
 function put(s,j){
   if(dual&&contents(j).length)takeBack(contents(j)[0]);
   let list=contents(j),xx=j.x;
   if(!list.length)xx-=dual?0:39;
   if(list.length===1)xx=j.x+(list[0].x<j.x?45:-45);
   if(list.length>=2)xx=j.x+(list.length===2?-26:44);
   xx=clamp(xx,j.x-W/2+8+s.r,j.x+W/2-8-s.r);
   s.landing=landingY(s,xx,list);s.jar=j;s.wet=0;
   migrate(s,xx,top-22,'arc');sound('whoosh')
 }
 function stone(s,x=s.x,y=s.y){
   const r=s.r;
   if(!s.jar&&s.at==='rest')shadow(x,y+r*.65,r*1.16,r*.25,.46);
   art('pebble',x,y,r*2,r*1.49,s.angle,s.k%2===0);
 }
 function jar(j,t){
   const {x,h,wave}=j, l=x-W/2,r=x+W/2;
   shadow(x,bottom+9,W*.7,24,.34);
   oval(x,top,W*.53,15,'#fffcdf29','#566756ba',6);
   rr(l,top,W,bottom-top+11,25,grad(l,0,r,0,'#c9e5eb99','#f9ffff25','#b7edff30','#97c1cd80'),'#faffffc4',5);
   oval(x,bottom-9,W*.49,17,'#39636097','#defdffbb',4);
   c.save();c.beginPath();c.roundRect(l+4,top,W-8,bottom-top+5,18);c.clip();
   const lineY=u=>h+wave*5.5*sin(t*14+u*.083);
   const edge=[];
   for(let i=l;i<=r+6;i+=6)edge.push([i,lineY(i)]);
   shape([...edge,[r,bottom+20],[l,bottom+20]],grad(0,h,0,bottom+8,'#61e3ff8c','#2db1d7a3','#0c6d90d9'));
   for(let s of contents(j))if(s.at==='settled'||s.at==='sink')stone(s);
   shape([...edge,[r,bottom+20],[l,bottom+20]],grad(l,0,r,0,'#155c84a0','#a9fcff21','#079fc457','#58e4f820','#153f6ba5'));
   for(let n=0;n<7;n++){
     let y=bottom-18-((t*(8+n)+n*18)%(bottom-h-22));
     ball(l+22+(n*43%(W-40))+sin(t*2+n)*4,y,2+n%3,.78)
   }
   oval(x,h,W*.48,10,'#cbffff68','#2388a4da',3);
   shape(edge,null,'#eaffffed',2.7);
   rr(l+6,top+26,11,bottom-top-55,7,grad(l+6,0,l+17,0,'#ffffff38','#ffffffce','#ffffff32'));
   rr(r-20,top+49,7,103,3,'#ffffffcc');rr(r-20,bottom-88,7,48,3,'#ffffff9c');
   c.restore();
   oval(x,top,W*.54,15,'#d5fcff4d','#fffdf5',4);
   oval(x,top,W*.505,11,'#ceeefa19','#558c9191',2);
   shape([[l+3,top+8],[x,top+28,r-2,top+8]],null,'#e8ffffe6',6);
   shape([[l+17,bottom-3],[x,bottom+18,r-14,bottom-3]],null,'#f7ffffbb',5);
   c.save();c.setLineDash([7,6]);line(l-5,init,r+3,init,'#faffffc9',2.5);c.restore();
   oval(l,init,8,8,'#ffc84a','#fff5d8',2.2);
   if(L===2){
      line(l-8,goal,r+8,goal,'#925014bf',9);
      line(l-8,goal-1,r+8,goal-1,'#ffe053',6);
      oval(r+8,goal,9,9,'#ffe053','#fffdeb',2)
   }
   if(dual&&contents(j).length&&h<init-6){
      line(r-15,init-3,r-15,h+6,'#fff7c6',3);
      shape([[r-23,h+13],[r-15,h+2],[r-7,h+13]],'#fff7c6')
   }
 }
 function flying(){return stones.some(s=>s.at==='arc'||s.at==='sink'||s.at==='back')}
 function update(dt){
   for(let s of stones){
    if(s.at==='settled')s.y=mix(s.y,s.landing,1-Math.exp(-16*dt));
    if(['settled','rest','held'].includes(s.at))continue;
    s.p=clamp(s.p+dt/(s.at==='sink'?.64:.44),0,1);
    let p=s.p;
    if(s.at==='sink'){
      s.x=s.rx;s.y=mix(s.sy,s.ry,p*p*(2-p));s.angle+=dt*(s.k%2?.7:-.7);
      const w=clamp((s.y+spread(s)-s.jar.h)/(spread(s)*2),0,1);
      if(w>0&&s.wet===0)splash(s.jar,s.x,s.r);
      s.wet=Math.max(s.wet,ease(w));
      if(p===1){s.at='settled';s.wet=1;s.angle=(s.k-1.4)*.12;updateLook();sound('soft')}
    }else{
      s.x=mix(s.sx,s.rx,ease(p));s.y=mix(s.sy,s.ry,p)-(s.at==='arc'?62:86)*4*p*(1-p);
      if(p===1){
        if(s.at==='arc')migrate(s,s.x,s.landing,'sink');
        else {s.at='rest';s.angle=(s.k-1.4)*.19;updateLook()}
      }
    }
   }
   for(let j of jars){
     j.h=mix(j.h,surface(j),1-Math.exp(-14*dt));
     j.wave*=Math.exp(-3.8*dt)
   }
   if(!flying()&&!held&&target()){
    stage+=dt;
    if(stage>.6&&!won){happy=1.6;win(['水面升高啦','大石子升得多','乌鸦喝到水啦'][L])}
   }else stage=0;
 }
 function hit(x,y){return [...stones].reverse().find(s=>dist(x,y,s.x,s.y)<s.r+14)}
 function vessel(x,y){return jars.find(j=>near(x,y,j.x,287,W/2+13,202))}
 function tapCrow(){crowBop=1;sound('chirp');burst(164,164,'#ffe588',6)}
 return {
  draw(t,dt){
   clock=t;update(dt);
   if(jet>0){
     jet-=dt;
     for(let i=0;i<16;i++){
       let q=((t*1.7+i/16)%1),x=750-81*q,y=118+188*q*q;
       c.save();c.globalAlpha=clamp(jet*3,0,.85);
       drop(x,y,3+4*q);c.restore()
     }
     oval(669,306,33+10*sin(t*9),6,'#c0f9ff59','#e2faffb6',2)
   }
   happy=Math.max(0,happy-dt);crowBop=Math.max(0,crowBop-dt*2.5);
   const hop=sin(crowBop*PI)*25,drink=sin(happy*PI/1.6),xx=dual?131:173;
   shadow(xx,438,107,21,.41);
   art('crow',xx+(L===2?143:10)*drink,285-hop-(L===2?51:10)*drink+2*sin(t*2.5),dual?247:285,292,.07*hop/25+drink*.22);
   for(let j of jars)jar(j,t);
   for(let s of stones)if(s.at==='arc'||s.at==='rest'||s.at==='back')stone(s);
   for(let p of sprays){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=670*dt;p.life-=dt;drop(p.x,p.y,p.R*Math.min(1,p.life*5+.3))}
   sprays=sprays.filter(p=>p.life>0);
   if(held){shadow(held.x,held.y+held.r+20,held.r,9,.36);stone(held)}
   if(!won&&!held&&!flying()&&!target()&&t-lastAction>.35){
    const j=dual?jars.find(j=>!contents(j).length)||jars[1]:jars[0];
    const other=dual?contents(jars.find(a=>a!==j))[0]:null;
    const remove=excess(j);
    const s=(pair||stones).find(a=>!a.jar&&(!other||Math.abs(a.r-other.r)>5));
    if(remove)ring(remove.x,remove.y,27);
    else if(s)ring(s.x,s.y,27,j.x,top+23)
   }
  },
  focus(x,y){return !!(hit(x,y)||vessel(x,y)||near(x,y,761,117,87,41)||x<255&&y>130)},
  down(x,y){
    lastAction=clock;
    if(near(x,y,761,117,87,41)){jet=jet>0?0:2.2;sound('drop');return}
    if(x<245&&y>125&&y<451){tapCrow();return}
    if(flying())return;
    const j=vessel(x,y),s=hit(x,y);
    if(s&&s.jar){takeBack(s);return}
    if(!s){if(j){splash(j,j.x,27);if(!won)tip('拖颗石子进来')}return}
    held=s;s.at='held';sx=x;sy=y;moved=false;sound('tap')
  },
  move(x,y){if(held&&dist(x,y,sx,sy)>7)moved=true;if(held&&moved){held.x=clamp(x,held.r,960-held.r);held.y=clamp(y,97,498)}},
  up(x,y){
   if(!held)return;const s=held;held=null;
   const j=moved?vessel(x,y):(jars.find(j=>!contents(j).length)||jars[0]);
   if(j)put(s,j);else takeBack(s)
  },
  cancel(){if(held){held.x=held.X;held.y=held.Y;held.at='rest';held=null}}
 }
};


// 晾晒试验。湿巾同材同量，时间和风速同步，折叠状态改变晾晒速度。
games[16]=function(L){
 let sim=0,auto=false,fan=0,turn=0,bop=0,ready=0,gesture=null,rain=0;
 const towels=[{x:410,wide:L===1},{x:691,wide:L===2}];
 for(let a of towels){a.spread=+a.wide;a.wet=1;a.swing=0}
 const tx=284,ty=463,travel=507;
 const rope=x=>142+31*(1-((x-549)/327)**2);
 const hint=['展开左边的手巾','拨一拨太阳','两条都晾干'][L];
 tip(hint);
 const tex=document.createElement('canvas');tex.width=400;tex.height=400;
 const tc=tex.getContext('2d');
 tc.fillStyle='#fff4d4';tc.fillRect(0,0,400,400);
 for(let i=0;i<400;i+=58){
  tc.fillStyle='rgba(203,45,30,.59)';
  tc.fillRect(i,0,31,400);tc.fillRect(0,i,400,31)
 }
 for(let i=0;i<400;i+=3){
  tc.fillStyle='rgba(255,236,205,.23)';tc.fillRect(i,0,1,400);tc.fillRect(0,i,400,1);
  tc.fillStyle='rgba(86,38,17,.14)';tc.fillRect(i+1,0,1,400);tc.fillRect(0,i+1,400,1);
 }
 for(let n=0;n<2;n++){
  tc.strokeStyle='#96291b';tc.lineWidth=2;tc.setLineDash(n?[6,3]:[]);tc.strokeRect(2+n*7,2+n*7,396-14*n,396-14*n)
 }
 function fold(i,b){
   let a=towels[i];
   if(a.wide===b)return;
   a.wide=b;a.swing=1;ready=0;sound('soft');
   if(!won)tip(L===0?(towels[0].wide&&!towels[1].wide?'一展一折！':hint):'再拨一次太阳')
 }
 function resetRain(){
   rain=1;sim=0;auto=false;bop=.6;ready=0;sound('drop');
   for(let a of towels){a.wet=1;a.swing=1}
   if(!won)tip(hint)
 }
 function wind(){fan=fan?0:1;if(sim>0)setClock(sim);sound(fan?'whoosh':'click');for(let a of towels)a.swing=.8}
 function speed(a){return (.28+.8*(+a.wide))*(1+fan*.27)}
 function setClock(t){
   const prev=sim;sim=clamp(t,0,1);
   // Each scrub replays from the same wet starting point, a controlled comparison.
   for(let a of towels)a.wet=Math.max(0,1-sim*speed(a));
   if(prev<1&&sim===1){
    sound('chirp');auto=false;
    if(!won&&L===2&&!towels.every(a=>a.wide))tip('把湿手巾展开');if(!won&&L===1&&(!towels[0].wide||towels[1].wide))tip('左边展开，右边折起')
   }
 }
 function peg(x,y,dir){
  c.save();c.translate(x,y);c.rotate(.11*dir);
  shadow(1,12,10,5,.26);
  rr(-8,-22,16,46,4,grad(-8,0,8,0,'#82502e','#ffd583','#d7974d','#8d4815'),'#815533',1);
  line(-6,-20,-6,13,'#ffe1a5',1.6);line(4,-16,4,6,'#c98947',1.4);
  oval(0,1,5,5,'#5c4837');oval(-1,0,3.1,3.1,'#b39f84');line(-7,4,6,4,'#65402b',1.5);
  c.restore()
 }
 function towel(a,i,t){
   let w=71+a.spread*134,x=a.x,off=14*fan+8+12*a.swing,wet=a.wet;
   const bend=u=>u*u*(off*(.86+sin(3*t+1.4*u+i)*.5)-5);
   const y=rope(x)-4;
   shadow(x+3,414,w*.54,8,.18);
   c.save();c.translate(x,y);
   if(a.spread<.95){
    c.save();c.globalAlpha=1-a.spread;
    rr(-w/2+8,3,w+3,191,3,'#951d16','#7a2415',2);
    rr(-w/2-4,1,w+10,187,3,'#ce4a32','#a4271c',2);c.restore()
   }
   c.save();c.shadowColor='#67281466';c.shadowBlur=8;c.shadowOffsetX=3;c.shadowOffsetY=6;
   c.beginPath();
   const strips=34, bottom=[];
   for(let j=0;j<=strips;j++){
    let u=j/strips,lx=-w*.5+u*w;
    let b=184+sin(2*t+u*PI*4+i)*2+sin(u*17+i)*2;
    c.lineTo(lx,rope(x+lx)-rope(x)+sin(u*16)*2);
    bottom.push([lx+bend(1),b])
   }
   for(let k=strips;k>=0;k--)c.lineTo(...bottom[k]);
   c.closePath();c.fillStyle='#aa3826';c.fill();c.clip();c.shadowColor='transparent';
   for(let j=0;j<48;j++){
    let u=j/48,sh=400/48;
    c.drawImage(tex,0,sh*j,168+a.spread*232,sh+1,-w/2+bend(u)-1,u*198-10,w+4,198/48+2)
   }
   for(let j=0;j<6;j++){
    let x0=-w/2+j*w/6-3;
    const g=grad(x0,0,x0+w/6,0,'#6723164d','#fff3d426','#fda17503','#762e1436');
    c.fillStyle=g;c.fillRect(x0,-10,w/6+1,220)
   }
   c.fillStyle='rgba(76,14,27,'+wet*.42+')';c.fillRect(-150,-14,300,215);
   c.fillStyle=grad(0,0,0,185,'#78291488','#ffdd9e17','#f4995e08','#6a17092b');c.fillRect(-150,-14,300,225);
   c.restore();
   c.restore(); // 将布面的局部坐标恢复到舞台
   for(let dir of [-1,1])peg(x+dir*(w/2-12),rope(x+dir*(w/2-12)),dir);
   if(wet>.13){
     for(let k=0;k<2;k++){
       let u=(t*(.86+k*.29)+k*.62+i*.31)%1;
       c.save();c.globalAlpha=(1-u)*wet;
       let xx=x+(.25-k*.5)*w+bend(1);
       drop(xx,y+188+u*u*60,6-u);c.restore()
     }
   }else if(wet===0){
     for(let j=0;j<3;j++){
      let s=1+sin(t*4+j*2);
      let xx=x+w*(j-1)*.31,yy=y+45+(j%2)*54;
      shape([[xx,yy-7*s],[xx+2,yy-2],[xx+6*s,yy],[xx+2,yy+2],[xx,yy+7*s],[xx-2,yy+2],[xx-6*s,yy],[xx-2,yy-2]],'#fff7a7')
     }
   }
   if(L>0){
    let a0=x-52;
    rr(a0,385,105,18,9,'#f8e9c6','#815735',2);
    if(wet>.01)rr(a0+3,388,Math.max(1,99*wet),12,6,grad(0,388,0,400,'#a6edfe','#218bc6'));
    drop(a0+1,394,11)
   }
 }
 function clockFace(t){
   shadow(538,481,296,15,.24);
   rr(tx-30,ty-23,travel+61,48,24,grad(0,ty-24,0,ty+26,'#fed493','#be7337','#995323'),'#854923',2);
   rr(tx-28,ty-23,travel+56,41,21,grad(0,ty-23,0,ty+19,'#fff5da','#ffdc95'),'#fff1cd',2);
   rr(tx,ty-7,travel,10,5,'#a86c3c');
   if(sim>0)rr(tx,ty-6,travel*sim,7,4,'#ffb334');
   for(let j=0;j<8;j++)oval(tx+travel*j/7,ty-2,3.5,3.5,'#fff7c1');
   c.save();c.translate(tx+travel*sim,ty-2);c.rotate(t*.44);
   for(let j=0;j<10;j++){c.rotate(PI*.2);shape([[-7,-23],[0,-35],[7,-23]],'#ffb226','#c87212',1)}
   oval(0,0,26,26,grad(-7,-24,9,24,'#fff8ac','#ffcc39','#f59114'),'#ae5519',2);
   c.restore();
   if(auto){line(tx+travel*sim-5,ty-10,tx+travel*sim-5,ty+6,'#af581d',4);line(tx+travel*sim+5,ty-10,tx+travel*sim+5,ty+6,'#af581d',4)}
   else shape([[tx+travel*sim-6,ty-12],[tx+travel*sim+10,ty-2],[tx+travel*sim-6,ty+8]],'#a4511c')
 }
 function pinwheel(){
   c.save();c.translate(853,133);c.rotate(turn);
   for(const color of ['#e54c32','#ffc648','#40ac91','#56bbe2']){
    c.rotate(PI/2);
    shape([[0,0],[-33,-31],[24,-45],[13,-3,0,0]],color,'#fff2c975',2);
    shape([[0,0],[-33,-31],[-38,-13,-11,-4]],'#7d41264d')
   }
   oval(0,0,8,8,'#ffef9a','#8d4317',2);c.restore()
 }
 function piece(x,y){return towels.findIndex(a=>near(x,y,a.x,263,60+a.spread*63,140))}
 return {
  draw(t,dt){
   turn+=dt*(fan?7:.36);
   bop=Math.max(0,bop-dt);rain=Math.max(0,rain-dt);
   if(auto)setClock(sim+dt*(fan?.76:.49));
   for(let a of towels){a.swing=Math.max(0,a.swing-dt);a.spread=mix(a.spread,+a.wide,1-Math.exp(-14*dt))}
   if(fan)for(let i=0;i<13;i++){
     const x=(t*(128+11*i)+i*113)%1010-20,y=118+i*23+sin(t*4+i)*11;
     oval(x,y,6,2.5,i%2?'#e6e992':'#eafaffb5')
   }
   for(let x of [238,866]){
    shadow(x,425,25,7,.48);
    rr(x-11,98,22,328,9,grad(x-11,109,x+11,109,'#885329','#ffda96','#c5804d','#75401e'),'#69361e',2);
    oval(x,99,13,6,'#fed896','#875225',2);
    for(let j=0;j<3;j++)line(x-11,140+3*j,x+11,143+3*j,'#ddb16a',4)
   }
   shape([[235,140],[550,209,870,140]],null,'#724625',7);shape([[235,138],[550,207,870,138]],null,'#f5dfae',3);
   shadow(118,454,94,19,.3);art('bear',116,301-Math.sin(bop/.6*PI)*32+sin(2.4*t)*1.4,202,315,-.07*bop);
   for(let i=0;i<2;i++)towel(towels[i],i,t);
   pinwheel();
   if(L>0)clockFace(t);
   if(rain>0)for(let k=0;k<14;k++)drop(331+k*36,115+(1-rain)*(212+k*7),rain*5);
   const right=L===0?towels[0].wide&&!towels[1].wide:L===1?(sim>.997&&towels[0].wet===0&&towels[1].wet>.3):(towels.every(a=>a.wet===0&&a.wide));
   ready=right&&!gesture?ready+dt:0;
   if(!won&&ready>.68)win(['手巾夹好啦','展开干得快','都晒干啦'][L]);
   if(!won&&!right&&!gesture&&!auto){
     if(L===0||!towels[0].wide||(L===1&&towels[1].wide)||(L===2&&!towels[1].wide)){
       let a=towels[!towels[0].wide?0:1];
       ring(a.x,a===towels[0]?254:265,29)
     }else ring(tx+sim*travel,ty,28,tx+travel,ty)
   }
  },
  focus(x,y){return piece(x,y)>=0||x<210||dist(x,y,853,133)<54||L>0&&near(x,y,540,ty,305,39)},
  down(x,y){
   if(dist(x,y,853,133)<54){wind();return}
   if(x<209&&y>120&&y<470){resetRain();return}
   if(L>0&&near(x,y,538,ty,300,42)){
     gesture={clock:true,x,y,was:auto,old:sim,moved:false};auto=false;return
   }
   const i=piece(x,y);if(i<0)return;
   let a=towels[i];
   gesture={x,y,i,old:a.wide,was:auto,moved:false};auto=false;a.swing=.8;sound('tap')
  },
  move(x,y){
   let g=gesture;if(!g)return;
   if(dist(x,y,g.x,g.y)>11)g.moved=true;
   if(!g.moved)return;
   if(g.clock)setClock((x-tx)/travel);
   else {let a=towels[g.i];fold(g.i,Math.abs(x-a.x)>61)}
  },
  up(x,y){
   const g=gesture;if(!g)return;
   this.move(x,y);gesture=null;
   if(g.clock&&!g.moved){
    if(dist(x,y,tx+sim*travel,ty)<43){if(sim>=.995)setClock(0);auto=!g.was;sound('click')}
    else setClock((x-tx)/travel)
   }else if(!g.clock){
    if(!g.moved)fold(g.i,!g.old);
    if(L&&sim>0&&towels[g.i].wide!==g.old){setClock(0);auto=true}else auto=g.was
   }
  },
  cancel(){
   if(!gesture)return;
   if(gesture.clock)setClock(gesture.old);else towels[gesture.i].wide=gesture.old;
   auto=gesture.was;gesture=null;if(!won)tip(hint)
  }
 }
};


// 荷叶下的成长相册。相片阶段离散变化，蝌蚪、波纹、气泡的运动各自更新。
games[17]=function(L){
 let progress=0,view=0,held=null,clock=0,jump=0,ending=0,hits=0,lastEgg=0,flash=0;
 const snapshots=new Set([0]),shots=[0],ripples=[],motes=[];
 const xs=[202,420,620,820],trackY=458;
 const seeds=[[240,270],[380,346],[511,280]].map(([X,Y],i)=>({X,Y,x:X,y:Y,i,vx:0,vy:0,hatched:false}));
 const story=['轻点三丛蛙卵','拖动圆环看变化','按顺序收集照片'];
 tip(story[L]);
 function ripple(x,y){ripples.push({x,y,q:0})}
 function pop(x,y){
   for(let n=0;n<9;n++)motes.push({x,y,r:Math.random()*6+3,vx:Math.random()*100-50,vy:-(70+Math.random()*80),life:.4+Math.random()*.42});
   sound('drop')
 }
 function eggCluster(x,y,s,t){
   c.save();c.translate(x,y);c.scale(s,s);
   for(let i=0;i<7;i++){
    const a=i*PI/3,b=i===6?0:30,u=b*cos(a),v=b*sin(a)*.9;
    let g=c.createRadialGradient(u-4,v-4,3,u,v,20);
    g.addColorStop(0,'#fafae676');g.addColorStop(.69,'#e2fdde65');g.addColorStop(.9,'#fff9c6a6');g.addColorStop(1,'#fffdedd6');
    oval(u,v,19,18,g,'#f5ffe9b5',1.4);
    oval(u-2*cos(t+i),v+1,9,8,grad(u-6,v-7,u+4,v+6,'#888468','#22261f','#403928'));
    oval(u-4,v-5,2.5,1.6,'#f2ffffa3');oval(u-8,v-11,5,2,'#fff');
    oval(u+10,v+10,2,1,'#fffdba')
   }
   c.restore()
 }
 function frogAt(x,y,r=1){
   y+=sin(clock*3)*2-(jump>0?46*sin(PI*(1-jump/.52)):0);
   art('frog',x,y,122*r,117*r,jump*.21,true)
 }
 function shot(i,x,y,w){
   if(!i)eggCluster(x,y,w*.0076,clock*.5);
   else if(i===1)art('tadpole',x,y,w,w*.39);
   else if(i===2)art('froglet',x,y,w,w*.64);
   else art('frog',x,y,w*.78,w*.74,0,true)
 }
 function desk(t){
   const cy=trackY;
   c.save();c.shadowColor='#061a2088';c.shadowBlur=13;c.shadowOffsetY=6;
   rr(114,405,785,106,43,grad(0,405,0,511,'#fff3ca','#ead6ad','#cfa571'),'#9a6b3c',2);
   c.restore();
   c.save();c.setLineDash([6,6]);rr(123,413,768,89,34,'#fffdf41a','#b7824e',1.4);c.restore();
   for(let j=0;j<4;j++){
     const x=xs[j],used=L===1?snapshots.has(j):shots.includes(j),hover=held&&held.n===j;
     if(j){
       let ax=(xs[j-1]+x)/2;
       shape([[ax-6,cy-9],[ax+4,cy],[ax-6,cy+9]],null,'#91683b',4)
     }
     oval(x,cy,62,40,used?'#35896b':'#9d764c');
     oval(x,cy-2,59,36,used?'#d6fbda':'#dfc291');
     if(L===1||used)shot(j,x,cy-2,76);else{
       c.save();c.setLineDash([4,5]);oval(x,cy,52,30,'#a67a5138','#fff4d8',2);c.restore();
       line(x-9,cy,x+9,cy,'#fff6dc',5);line(x,cy-9,x,cy+9,'#fff6dc',5)
     }
     if(used){oval(x+45,cy-22,12,12,'#327657','#e5ffbd',1.7);shape([[x+39,cy-22],[x+44,cy-18],[x+51,cy-27]],null,'#fffbd2',2.6)}
     if(hover)oval(x,cy,65,44,'#fffbe533','#fff5ba',3)
   }
   if(L===1){
    const i=Math.min(2,Math.floor(progress)),xx=mix(xs[i],xs[i+1],progress-i);
    oval(xx,cy,66,44,'#fff7ab18','#955223',6);
    oval(xx,cy-1,65,43,'#ffc8340d','#ffdc6c',4.5)
   }
 }
 function select(v){
   const n=clamp(Math.round(v),0,3);
   progress=clamp(v,0,3);
   if(n===view)return;
   view=n;snapshots.add(n);sound('pop');flash=.48;
   if(!won)tip(['水里的卵','小蝌蚪孵出来啦','有腿还有尾巴','尾巴变短消失'][n])
 }
 function scrub(x){
   const v=atX(x),n=Math.round(v);
   if(Math.abs(n-view)>1){
     const dir=Math.sign(n-view);
     for(let i=view+dir;i!==n;i+=dir)snapshots.add(i)
   }
   select(v)
 }
 function atX(x){
  if(x<=xs[0])return 0;
  for(let j=0;j<3;j++)if(x<xs[j+1])return j+(x-xs[j])/(xs[j+1]-xs[j]);
  return 3
 }
 function actor(x,y){
   if(near(x,y,789,138,86,63))return 3;
   if(near(x,y,688,298,99,65))return 1;
   if(near(x,y,440,299,105,72))return 2;
   if(near(x,y,188,292,86,81))return 0;
   return -1
 }
 function addShot(n){
   if(shots.length===4){pop(xs[n],458);return}
   if(n===shots.length){
     shots.push(n);sound('click');burst(xs[n],445,'#ffe677',9);
     if(!won)tip(['','再找长腿的','最后找青蛙','相册齐啦'][n])
   }else if(!won){
     tip(['','先找没长腿的','再找带尾巴的','最后找青蛙'][shots.length]);sound('soft')
   }
 }
 function swim(a,t,dt){
   if(!a.hatched)return;
   const goalX=a.X+sin(t*.73+a.i*1.55)*94+70,goalY=a.Y+sin(t*1.8+a.i)*31;
   a.vx+=(goalX-a.x)*dt*1.65;a.vy+=(goalY-a.y)*dt*3.1;
   a.vx*=Math.exp(-1.8*dt);a.vy*=Math.exp(-2.2*dt);
   a.x=clamp(a.x+a.vx*dt,80,866);a.y=clamp(a.y+a.vy*dt,223,458);
   art('tadpole',a.x,a.y,129,50,sin(t*7+a.i)*.1,a.vx<-1)
 }
 function waterFX(t,dt){
   for(let k=0;k<21;k++){
    const x=90+(k*177)%798+9*cos(t*.7+k),y=505-(k*56+t*(k%6+9))%299;
    ball(x,y,2+k%4,.45+.29*sin(k+t))
   }
   for(let o of ripples){
    o.q+=dt;
    c.save();c.globalAlpha=Math.max(0,1-o.q);
    oval(o.x,o.y,o.q*68,Math.max(1,o.q*17),'#eefff517','#dffeff',2);c.restore()
   }
   while(ripples[0]?.q>=1)ripples.shift();
   for(let i=motes.length-1;i>=0;i--){
     const o=motes[i];o.life-=dt;o.x+=o.vx*dt;o.y+=o.vy*dt;
     if(o.life<=0||o.y<190)motes.splice(i,1);
     else ball(o.x,o.y,o.r,clamp(o.life*3,0,1))
   }
 }
 function hatch(a){
  a.hatched=true;a.vx=108;a.vy=14;hits++;lastEgg=clock;
  pop(a.x,a.y);burst(a.x,a.y,'#cfffd4',7);
  if(!won)tip(['','还有两丛','还有一丛','小蝌蚪出生啦'][hits])
 }
 function leap(){if(jump>0)return;jump=.52;sound('chirp');ripple(789,196)}
 return {
  draw(t,dt){
    clock=t;flash=Math.max(0,flash-dt);jump=Math.max(0,jump-dt);
    waterFX(t,dt);
    shadow(790,187,60,10,.30);
    frogAt(789,139,.97);
    if(L===0){
     for(let a of seeds){
       if(!a.hatched)eggCluster(a.X,a.Y+sin(a.i+t*2)*4,1.17,t);
       else if(held?.a===a)art('tadpole',a.x,a.y,139,53);
       else swim(a,t,dt)
     }
     if(hits===3&&!won&&t-lastEgg>.94)win('都孵出来啦');
     const b=seeds.find(a=>!a.hatched);if(b&&!held)ring(b.x,b.y,36)
    }else if(L===1){
      const x=473+sin(t)*8,y=300+sin(t*2.3)*4;
      oval(x,y,186,94,'#faffe921','#fef9e59e',4);
      oval(x,y,172,84,'#e4ffff18','#dff8fb74',2);
      shape([[x-124,y-50],[x-94,y-75,x-37,y-77]],null,'#fff9daac',6);
      shot(view,x,y,[161,266,204,173][view]);
      if(flash>0)oval(x,y,183,91,'rgba(253,251,203,'+flash*.59+')');
      desk(t);
      if(snapshots.size===4&&!held)ending+=dt;else ending=0;
      if(!won&&ending>.84)win('青蛙长大啦');
      const q=[0,1,2,3].find(i=>!snapshots.has(i));
      if(!won&&!held&&q!==undefined)ring(xs[view],458,29,xs[q],458)
    }else{
      const pos=[[188,292],[688+sin(t*2)*11,298],[440+sin(t*1.8)*8,299],[789,138]];
      for(let j=0;j<3;j++){
       if(held?.n===j&&held.drag)continue;
       const [xx,yy]=pos[j];shot(j,xx,yy+sin(j+t*2)*5,[144,191,182][j])
      }
      desk(t);
      if(held&&held.drag)shot(held.n,held.x,held.y,114);
      if(shots.length===4){
       ending+=dt;
       if(ending<1.8){const n=Math.min(3,Math.floor(ending/.45));oval(xs[n],458,65,42,'#e5ffd630','#fff3a4',5)}
       if(ending>1.72&&!won){leap();win('长大相册集齐啦')}
      }else if(!held){const [xx,yy]=pos[shots.length];ring(xx,yy,28,xs[shots.length],458)}
    }
  },
  focus(x,y){return y>80},
  down(x,y){
    if(y<82)return;
    ripple(x,y);
    if(L===2){
      const n=actor(x,y);
      if(n===3)leap();
      if(n>=0){held={n,x,y,sx:x,sy:y,drag:false};return}
    }
    if(near(x,y,789,147,100,74)){leap();return}
    if(L===1){
      if(y>389){held={slider:true};select(atX(x));return}
      if(near(x,y,478,300,186,95)){select((view+1)%4);return}
    }
    if(L===0){
     const a=seeds.find(a=>!a.hatched&&dist(x,y,a.x,a.y)<85)||seeds.find(a=>dist(x,y,a.x,a.y)<70);
     if(a){if(!a.hatched)hatch(a);else{held={a};pop(a.x,a.y)}return}
     for(let a of seeds)if(a.hatched){a.vx=(x-a.x)*1.5;a.vy=(y-a.y)*2}
    }
    if(y>=196)pop(x,y);else sound('soft')
  },
  move(x,y){
   if(!held)return;
   if(held.slider){scrub(x);return}
   if(held.a){held.a.x=clamp(x,70,880);held.a.y=clamp(y,223,456);return}
   held.drag=held.drag||dist(x,y,held.sx,held.sy)>10;
   held.x=x;held.y=y
  },
  up(x,y){
    let h=held;held=null;if(!h)return;
    if(h.slider){scrub(x);select(view);return}
    if(h.a){h.a.vx=62;h.a.vy=-23;return}
    if((!h.drag&&dist(x,y,h.sx,h.sy)<10)||dist(x,y,xs[shots.length]??-100,458)<93)addShot(h.n);
    else if(!won)tip('放进下一个空格')
  },
  cancel(){held=null;if(L===1)progress=view}
 }
}
})();

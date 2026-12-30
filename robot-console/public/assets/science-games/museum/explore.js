// 小贝科学万象馆：两个观察游戏。所有动效由场景时间驱动，问号打开时不推进。
(()=>{
const paper='#ffefd5',sea='#003bad',ink='#122c70',water='#76cde7',orange='#ff6715',earth='#673311';
const seed=i=>{let k=Math.sin(i*720.31+48.9)*44121.74;return k-Math.floor(k)};
function local(x,y,a,fn){c.save();c.translate(x,y);if(a)c.rotate(a);fn();c.restore()}
function poly(pp,col,stroke,width=2){
 c.beginPath();pp.forEach(([x,y],n)=>n?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
 if(col){c.fillStyle=col;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function fleck(x,y,s,sand,i){
 local(x,y,i*.15,()=>{c.fillStyle=(sand?['#ab570c','#ffb94b','#ffd17a','#c6740a']:['#fff','#fffced','#ffeacb','#e9ded1'])[i%4];c.fillRect(-s/2,-s/2,s,s*.89)})
}
function layer(){const q=document.createElement('canvas');q.width=1440;q.height=810;q.g=q.getContext('2d');q.g.scale(1.5,1.5);return q}
function dust(g,n,col){
 for(let i=0;i<n;i++){
   let u=seed(i+52345),r=seed(i+97228);
   g.fillStyle=col[i%col.length];g.fillRect(960*seed(i+111),540*u,.48+1.1*r*r,.55+1.18*r*r)
 }
}
function tick(x,y){
 oval(x,y,19,19,sea,paper,3);line([[x-9,y],[x-2,y+7],[x+9,y-7]],paper,4)
}
function trail(a,b,t){
 c.save();c.setLineDash([1,13]);c.lineDashOffset=-t*32;line([a,b],paper,4.3);c.restore();
 local(b[0],b[1],Math.atan2(b[1]-a[1],b[0]-a[0]),()=>poly([[9,0],[-6,-9],[-3,0],[-6,9]],paper))
}
function droplet(x,y,r){
 c.beginPath();c.moveTo(x,y-r*1.4);c.bezierCurveTo(x+r*.55,y-r*.4,x+r,y,x+r,y+r*.35);c.arc(x,y+r*.35,r,0,PI);c.bezierCurveTo(x-r,y,x-r*.55,y-r*.4,x,y-r*1.4);
 c.fillStyle='#22bcdf';c.fill();c.strokeStyle=paper;c.lineWidth=2.4;c.stroke();oval(x-r*.37,y+r*.22,2,r*.38,paper)
}
function mound(x,y,rx,h,sand,qty){
 for(let i=0;i<qty;i++){
  const dx=(seed(i+42)-.5)*1.94,v=1-dx*dx;
  fleck(x+dx*rx,y+6*seed(i+926)-h*seed(i+334)*v,3+seed(i+25)*4,sand,i)
 }
}
games[26]=function(L){
 const positions=[304,648],plates=L===2?[201,740]:[209,667];
 const grain=layer();dust(grain.g,36800,['#ffeed242','#ffffff40','#ffefca35','#122c7031']);
 const load=L?[1,1]:[0,0],seen=[0,0],drops=[0,0];
 let stir=0,energy=0,angle=.72,dry=0,clock=false,done=false,hold=null,zoom=-1,magnify=0,settling=0,wrong=-1,rebound=0,delay=0;
 const both=()=>drops.every(n=>n>0);
 function complete(){if(!done){done=true;win()}}
 function add(i){if(!load[i]){load[i]=.01;tone(940,.2,'triangle',.05,375)}}
 function swirl(amt){
   stir=clamp(stir+amt,0,1);energy=1;settling=0;
 }
 function take(i){if(!drops[i]){drops[i]=.05;tone(370,.15,'sine',.065,820)}}
 function observe(i){
   if(load[i]<1)return;
   seen[i]=1;zoom=i;magnify=1.2;delay=0;
   tone(840,.14,'sine',.04,1160)
 }
 function update(dt){
  if(done)return;
  for(let i=0;i<2;i++){
   if(load[i])load[i]=Math.min(1,load[i]+dt*1.45);
   if(drops[i])drops[i]=Math.min(1,drops[i]+dt*2)
  }
  magnify=Math.max(0,magnify-dt);rebound=Math.max(0,rebound-dt);
  if(!L&&seen.every(Boolean)){delay+=dt;if(delay>.88)complete()}
  if(L===1){
   angle+=dt*(energy*8+.15);energy=Math.max(0,energy-dt*1.08);
   if(stir>=1&&energy===0){settling+=dt;if(settling>.64)complete()}
  }
  if(L===2&&clock&&drops.every(n=>n>=1)){
    dry=clamp(dry+dt*.78,0,1);if(dry>=1){delay+=dt;if(delay>.45)complete()}
  }
 }
 function backdrop(t){
   rr(0,0,960,540,0,sea);
   oval(485,116,119,119,paper);
   rr(0,331,960,209,0,orange);
   for(let x of positions)poly([[x-85,414],[x+223,352],[x+293,375],[x+54,419]],ink);
   if(L===2){
     local(480,101,dry*PI*1.5,()=>{
       for(let j=0;j<12;j++){c.rotate(PI/6);line([[0,37],[0,44]],orange,5)}
       oval(0,0,28,28,orange);
       line([[0,-19],[0,0],[13,7]],paper,4)
     });
     if(both()&&!clock&&!done)halo(480,101,50)
   }
   // 贝壳
   local(847,443,-.42,()=>{
     for(let j=0;j<9;j++){
       const a=(j-4)*.235;
       local(0,45,a,()=>{oval(0,-40,15,45,j%2?orange:'#fd8d36',paper,3)})
     }
     oval(0,45,13,7,paper)
   })
 }
 function cup(i,t){
   const center=positions[i],sign=i?1:-1,progress=load[i],moving=energy>.01;
   local(center,0,0,()=>{
    poly([[-137,119],[-107,401],[107,401],[137,119]],'#004ab3');
    oval(0,401,107,21,sea,paper,4);
    poly([[-130,184],[-107,395],[107,395],[130,184]],water);
    oval(0,394,106,15,water);oval(0,185,130,14,'#95e1ef',paper,3);
    c.save();c.beginPath();c.rect(-117,116,234,290);c.clip();
    // 同时搅拌，沙粒受扰后重新沉到底部，少量盐粒最终完全溶解。
    for(let j=0;j<146;j++){
      let dissolved=i?0:(L===2?1:L===1?stir:.16*progress);
      if(!progress||seed(j+56)<dissolved)continue;
      const f=clamp((progress-seed(j+212)*.32)*1.5,0,1);
      const u=seed(j+2),r=seed(j+920),phase0=angle+TAU*u;
      let x0=(u-.5)*163;
      let y0=396-(1-(x0/88)**2)*r*25;
      let x=x0*f+Math.sin(j)*15*(1-f),y=117+(y0-117)*f*f;
      if(L===1){
        x+=(Math.sin(phase0)*(32+r*63)-x)*energy;
        y-=energy*(21+154*seed(j+321)-19*Math.sin(phase0));
      }
      fleck(x,y,3+4*seed(j+568),i,j)
    }
    if(moving){
      c.globalAlpha=energy*.85;
      for(let j=0;j<5;j++){
        let pts=[];
        for(let v=0;v<55;v++){let z=angle*1.1+j*.12+v*.145;pts.push([Math.sin(z)*(33+v*.92),355-v*2.95+Math.cos(z)*6+j*1.9])}
        line(pts,j%2?'#abf3f5':paper,2.2)
      }c.globalAlpha=1
    }
    c.restore();
    if(L===1){
      const x=sign*74*Math.cos(angle),sx=sign*60*Math.cos(angle+.5);
      line([[sx,355],[x,73]],'#fff1d9',12);
      oval(x,73,9,12,paper);
      local(sx,351,Math.atan2(sx-x,278)*-1,()=>oval(0,0,15,26,paper))
    }
    line([[-138,119],[-107,401]],paper,5);line([[138,119],[107,401]],paper,5);
    oval(0,119,138,16,null,paper,4.6);oval(0,398,106,10,null,paper,3.2);
    line([[-121,141],[-111,233]],'#fffdf0ba',8);line([[103,326],[97,385]],'#fffdf0cd',5);
    if(!L&&progress>=1&&!seen[i])halo(0,366,34);
    if(!L&&seen[i])tick(75,149);
    if(L===2){
      if(!drops[i]){droplet(0,234+Math.sin(t*3)*3,17);halo(0,234,31)}
      else tick(75,149)
    }
   })
 }
 function plate(i,t){
   const x=plates[i],y=467;
   const extra=wrong===i&&rebound>0?Math.sin(rebound*27)*6:0;
   local(x+extra,y,0,()=>{
    oval(57,35,163,17,ink);
    const color=i&&L!==2?paper:sea;
    oval(0,9,110,39,color,paper,4);
    oval(0,-4,109,30,ink,paper,4);
    if(L!==2){
      mound(0,0,90,load[i]?20:36,i,load[i]?150:325);
      if(!L&&!load[i]&&hold?.i!==i){

       trail([0,-50],[i?0:52,-112],t)
      }
    }else{
      if(!drops[i]){c.save();c.setLineDash([5,7]);oval(0,-6,71,17,null,'#a5d7ee',2);c.restore()}
      else{
       if(drops[i]<1)droplet((1-drops[i])*(positions[i]-x),-22-205*(1-drops[i]),14);
       else if(dry<1)oval(0,-7,76*Math.sqrt(1-dry),20*(1-dry),water);
       if(!i&&dry>.35)mound(0,-3,57,18,false,Math.round((dry-.35)*240))
      }
    }
   })
 }
 function lens(i){
   const x=positions[i],r=67,y=281;
   c.save();line([[x+41,y+43],[x+95,y+89]],ink,22);line([[x+41,y+43],[x+95,y+89]],orange,13);
   oval(x,y,r,r,'#9adfed',ink,11);oval(x,y,r,r,null,paper,5);
   c.beginPath();c.arc(x,y,r-4,0,TAU);c.clip();
   for(let n=0;n<74;n++)fleck(x+(seed(n)-.5)*130,y+42-seed(887+n)*48,10+seed(n*3)*9,i,n);
   c.restore()
 }
 return {
   help:['把两碟里的盐和沙分别拖进上方的杯子。等颗粒落下，点两个杯底放大看。','转动任一把勺子，或点勺子三次。两杯一起搅，停下来等一等，看看沙和盐有什么不同。','从两杯上层各拖一滴清液到对应的蓝碟，再点太阳让水蒸发。看看哪只碟里有白色盐晶。'][L],
   down(x,y){
    if(done)return;
    const i=+(x>480);
    if(!L){
      if(y>416&&Math.abs(x-plates[i])<132)hold={x,y,i,ox:x,oy:y};
      else if(y>274&&Math.abs(x-positions[i])<128)observe(i);
      else if(y>92&&Math.abs(x-positions[i])<143)add(i)
    }else if(L===1){
      if((y>60&&y<423&&Math.abs(x-positions[i])<152)||dist(x,y,480,459)<44)hold={x,y,i,length:0}
    }else if(dist(x,y,480,100)<62&&both()){
       clock=true;tone(750,.16)
    }else if(y>148&&y<315&&Math.abs(x-positions[i])<130&&!drops[i])hold={x,y,ox:x,oy:y,i};
    else if(y>414&&Math.abs(x-plates[i])<124)take(i)
   },
   move(x,y){
    if(!hold||done)return;
    if(L===1){
      const d=dist(x,y,hold.x,hold.y);hold.length+=d;
      if(d>1){swirl(d/580);angle+=d/130}
    }
    hold.x=clamp(x,10,950);hold.y=clamp(y,38,510)
   },
   up(x,y){
    if(!hold||done)return;
    const h=hold,i=h.i;hold=null;
    if(L===1){if(h.length<20)swirl(.34);tone(375,.14,'sine',.055,540);return}
    const tap=dist(h.ox,h.oy,x,y)<18;
    if(tap||(!L?y<421&&y>45&&Math.abs(x-positions[i])<155:y>388&&Math.abs(x-plates[i])<147)){
      if(!L)add(i);else take(i)
    }else{wrong=i;rebound=.51;tone(250,.18,'triangle',.045,171)}
   },
   cancel(){hold=null},
   draw(t,dt){
    update(dt);backdrop(t);
    for(let i=0;i<2;i++){cup(i,t);plate(i,t)}
    if(L===1){
      for(let j=0;j<3;j++)oval(450+j*30,471,9,9,stir*3>=j+.98?paper:ink,paper,2)
      if(!energy&&stir<1){
       c.beginPath();c.arc(480,102,29,t*2,t*2+4.8);c.strokeStyle=orange;c.lineWidth=5;c.stroke();
       local(480,102,t*2+4.8,()=>poly([[29,10],[19,-4],[39,-4]],orange))
      }
    }
    if(hold&&L!==1){
     const {x,y,i}=hold;
     if(L===2){droplet(x,y,17);halo(plates[i],464,42)}
     else{line([[x,y],[x+(i?75:-75),y-45]],paper,10);oval(x,y,34,10,paper,ink,2);mound(x,y-5,26,17,i,43);halo(positions[i],119,42)}
    }
    if(magnify>0)lens(zoom);
    c.drawImage(grain,0,0,960,540)
   }
 }
};


// 岩层保留最初的骨架插图。砂层在独立缓冲上由刷子沿手势实际擦除。
// 拼接槽只遮住相应骨骼的局部，不把推测复原的部分当作原始发现。
games[28]=function(L){
 const slots=[[322,458,61,55],[500,460,97,52],[690,460,92,53]];
 const target=L===1?[579,224]:[180,253],targetAngle=L===1?1:2;
 const patches=[[77,277],[118,273],[163,265],[207,256],[248,246],[289,235],[330,225]];
 const cover=layer(),g=cover.g;
 const brushed=patches.map(()=>false);
 const trails=[];
 let hold=null,busy=0,nextWait=0,done=false,rests=false,wrong=-1,error=0,reveal=100,angle=[0,0,0],sel=-1,cursor=0;
 if(!L){
   // 矿砂层的不规则轮廓、立体石屑、方向性笔触。
   for(let k=0;k<125;k++){
    const x=35+k*2.62,y=290-.197*x;
    const r=34+22*Math.sin(PI*k/126)+11*seed(k+2756);
    g.fillStyle='#9a5323';g.beginPath();g.arc(x,y+6,r+2,0,TAU);g.fill()
   }
   for(let k=0;k<125;k++){
    const x=35+k*2.62,y=290-.197*x;
    const r=34+22*Math.sin(PI*k/126)+11*seed(k+2756);
    g.fillStyle='#e6a452';g.beginPath();g.arc(x,y,r,0,TAU);g.fill()
   }
   for(let k=0;k<13700;k++){
    const x=seed(k+45)*411-5,v=seed(k+7289)-.5,u=clamp(x/383,0,1),amp=59+Math.sin(PI*u)*88;
    const y=290-.197*x+v*amp;
    const r=.44+2.1*seed(k+345)**5;
    g.fillStyle=['#74361566','#87442099','#c77734bb','#ffcf87cc','#ffe9b6aa','#ec9d47c4'][k%6];
    g.fillRect(x,y,1.4*r,r);
    if(k%11===0){g.fillStyle='#ffe1a59c';g.fillRect(x,y-r,1.4*r,r*.72)}
   }
 }
 function erase(x,y){
  if(done||L)return;
  g.save();g.globalCompositeOperation='destination-out';
  g.beginPath();g.arc(x,y,35,0,TAU);g.fill();
  for(let j=0;j<14;j++){g.beginPath();g.arc(x+35*Math.sin(j),y+35*Math.cos(j),2+5*seed(x+j),0,TAU);g.fill()}
  g.restore();
  patches.forEach(([ax,ay],i)=>{
   if(!brushed[i]&&dist(x,y,ax,ay)<40){
    brushed[i]=true;
    tone(225,.09,'triangle',.044,105);
    for(let j=0;j<15;j++)trails.push([x,y,seed(j+19+i*35)*157-79,-54-111*seed(j+33),.47])
   }
  })
 }
 function brush(x,y){
  // 精细毛束从刷头延伸，隐藏原画中固定刷子的错位边缘。
  local(x,y,-.82,()=>{
   rr(31,-9,123,18,9,'#b4682f','#592914',2);line([[55,-6],[143,-6]],'#f5b46c',2);
   poly([[0,-26],[52,-17],[52,17],[0,26]],'#ffd389','#753910');
   for(let j=0;j<24;j++)line([[seed(j)*5-3,-25+j*2.1],[52,-16+j*1.34]],j%2?'#a9652d':'#fff2c3',1.3);
   rr(42,-20,24,40,3,'#d69256','#68361e');line([[47,-19],[47,19]],'#f7cb91',3);
   line([[59,-18],[59,18]],'#934818',2);oval(142,0,3,4,'#5e321e')
  })
 }
 function pointerRing(x,y,t){
  c.save();c.setLineDash([4,7]);c.lineDashOffset=-t*14;
  oval(x,y,39,39,null,'#ffedb9',3);c.restore()
 }
 function ring(x,y,r,a){
  local(x,y,a,()=>{
   c.beginPath();c.arc(0,0,r,-2.82,1.6);c.strokeStyle=earth;c.lineWidth=7;c.stroke();c.strokeStyle=paper;c.lineWidth=3;c.stroke();
   poly([[0,-r],[8,-r-6],[8,-r+6]],paper,earth,1)
  })
 }
 function shape(i){
   if(i===1){
    c.beginPath();c.moveTo(-89,20);c.bezierCurveTo(-57,-32,34,-59,85,-19);c.lineTo(81,-3);
    c.bezierCurveTo(36,-30,-36,-11,-73,40);c.closePath();
    return
   }
   const path=i===0?
   [[-10,-41],[10,-41],[14,-20],[27,-13],[43,-13],[46,2],[17,10],[17,29],[9,43],[-16,41],[-22,21],[-19,8],[-45,6],[-46,-6],[-39,-12],[-19,-13]]:
   [[-75,24],[-62,13],[-61,-2],[-48,1],[-32,-7],[-36,-17],[-21,-16],[-6,-25],[-10,-35],[5,-30],[19,-35],[20,-42],[32,-35],[49,-39],[59,-39],[81,-38],[61,-29],[56,-20],[47,-22],[34,-14],[29,-6],[22,-11],[8,-2],[6,8],[-4,6],[-21,16],[-25,27],[-33,20],[-41,27],[-42,41],[-52,39],[-56,33],[-71,39]];
   c.beginPath();path.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath()
 }
 function piece(index,x,y,r,mode,s=1){
   local(x,y,r,()=>{
    if(index===1&&mode!=='item'){c.rotate(-r);c.scale(.60,1);c.rotate(r)}
    c.scale(s,s);shape(index);
    if(mode==='slot'){
      c.save();c.shadowColor='#3c1a06b0';c.shadowBlur=9;c.fillStyle='#743415';c.fill();
      c.setLineDash([5,4]);c.strokeStyle='#ffdfa7';c.lineWidth=2.9;c.stroke();c.restore();
      return
    }
    if(mode==='striped'){
      c.fillStyle='#ffe2ad';c.fill();c.strokeStyle=earth;c.lineWidth=3;c.stroke();c.clip();
      for(let n=-155;n<151;n+=10)line([[n,-54],[n+50,50]],'#a953249a',3);
      return
    }
    c.save();c.clip();art('cover28',480-slots[index][0],270-slots[index][1],960,540);c.restore();
    shape(index);c.strokeStyle=earth;c.lineWidth=2.2;c.stroke()
   })
 }
 function gap(t){
   if(!L)return;
   const rot=L===1?-1.025:PI+.21,sz=L===1?.62:.98;
   let mask=reveal<265;
   if(!rests||(!mask&&L===2))piece(L,...target,rot,'slot',sz);
   else piece(L,...target,rot,'striped',sz);
   if(rests&&L===2){
      line([[100,372],[427,372]],earth,13);line([[100,372],[427,372]],paper,6);
      oval(reveal,372,19,19,'#2f725c','#ffe9aa',3);
      line([[reveal-8,372],[reveal+8,372]],paper,3);
      line([[reveal+3,367],[reveal+8,372],[reveal+3,377]],paper,3)
   }
   if(rests)return;
   for(let i=0;i<slots.length;i++){
    let [x,y,w,h]=slots[i];
    if(angle[i]||hold?.id===i){
     oval(x,y,w+5,h+2,'#6d552a','#d4a35c',2);
     for(let k=0;k<78;k++){
      let a=(seed(k)-.5)*w*1.7,d=(seed(k+59)-.5)*h*1.41;
      if(a*a/(w*w)+d*d/(h*h)<.90)line([[x+a,y+d],[x+a+5,y+d-2]],'#b6954f84',1.2)
     }
     if(hold?.id!==i)piece(i,x,y,-angle[i]*PI/2,'item',angle[i]%2?.64:.85)
    }
    if(sel===i||wrong===i&&error>0){
      c.save();c.setLineDash([6,5]);oval(x,y,w+6,h+6,null,wrong===i&&error>0?'#ff8056':'#fff4bd',3.3);c.restore();
      if(angle[i]!==targetAngle||i!==L)ring(x+w-11,412,15,-t*1.5)
    }
   }
   if(hold?.id>=0&&hold.moved)piece(hold.id,hold.x,hold.y,-angle[hold.id]*PI/2,'item',.84);
   if(!hold&&sel===-1){
      pointerRing(...target,t);
      for(let z=0;z<3;z++)ring(slots[z][0],402,12,-t*1.6)
   }
 }
 function place(i){
    if(i===L&&angle[i]===targetAngle){
      rests=true;nextWait=.5;sel=-1;tone(825,.17,'sine',.07,1340)
    }else{
      wrong=i;error=.85;sel=i;tone(235,.21,'triangle',.05,126)
    }
 }
 function finish(){if(!done){done=true;win()}}
 return {
  get help(){
    return !L?'沿尾巴从左到右刷开砂子。找全七段骨头，让进度点都亮起来。':L===1?'点下面的骨片，转到竖向。把弯弯的一片拖到肋骨中间的空位。':rests?'斜线是推测补上的部分。把尾巴下方的圆钮向右拖，看看原来的缺口。':'点骨片旋转，让尖端朝左，再拖到尾巴的缺口。装好后把圆钮推到右端，对比复原前后。'
  },
  down(x,y){
    if(done)return;
    if(!L){hold={x,y};erase(x,y);return}
    if(rests){
      if(L===2&&Math.abs(y-372)<43&&x<487){hold={slide:true};reveal=clamp(x,100,427)}
      return
    }
    if(sel>=0&&dist(x,y,...target)<81){place(sel);return}
    let id=slots.findIndex(([sx,sy,w])=>Math.abs(sx-x)<w&&Math.abs(y-sy)<68);
    if(id>=0){hold={id,x,y,ox:x,oy:y};sel=id}
  },
  move(x,y){
    if(!hold||done)return;
    if(hold.slide){reveal=clamp(x,100,427);return}
    if(!L){
      const n=Math.ceil(dist(x,y,hold.x,hold.y)/8);
      for(let j=1;j<=n;j++)erase(hold.x+(x-hold.x)*j/n,hold.y+(y-hold.y)*j/n)
    }else if(dist(x,y,hold.ox,hold.oy)>10)hold.moved=true;
    hold.x=x;hold.y=y
  },
  up(x,y){
    if(!hold||done){hold=null;return}
    if(hold.slide){
      reveal=clamp(x,100,427);
      if(reveal>=397)finish()
    }else if(L){
      if(!hold.moved&&dist(x,y,hold.ox,hold.oy)<11){
        angle[hold.id]=(angle[hold.id]+1)%4;tone(365,.1,'sine',.05,530)
      }else if(dist(x,y,...target)<90)place(hold.id)
    }
    hold=null
  },
  cancel(){hold=null},
  draw(t,dt){
   error=Math.max(error-dt,0);
   if(!L){
     c.save();c.globalAlpha=clamp(1-busy/.34,0,1);c.drawImage(cover,0,0,960,540);c.restore();
     if(hold)brush(hold.x,hold.y);
     for(let z of trails){
      z[0]+=z[2]*dt;z[1]+=z[3]*dt;z[3]+=388*dt;z[4]-=dt;
      if(z[4]>0)oval(z[0],z[1],2.1,2,'#ffd68c')
     }
     if(brushed.every(Boolean)){
       busy+=dt;
       if(busy>.35)finish()
     }else if(!hold){pointerRing(...patches[brushed.indexOf(false)],t);if(!brushed.some(Boolean))brush(56+Math.sin(t*2)*18,275-Math.sin(t*2)*5)}
     rr(37,350,209,38,19,'#562c13df','#ffe2a4',2);
     brushed.forEach((on,i)=>oval(60+i*27,369,7,7,on?'#ffc248':'#914e25','#ffe3b0',1.8))
   }else{
    gap(t);if(rests&&L===1){nextWait-=dt;if(nextWait<0)finish()}
   }
  }
 }
};
})();

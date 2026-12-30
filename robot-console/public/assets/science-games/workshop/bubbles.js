games[12]=function(L){
 const wands=['starWand','triangleWand','roundWand'];
 let choice=0,used=new Set(),bubbles=[],floaters=[],dipAt=-2,dipping=false,charged=false,hand=null,jet=-3,bounce=-3,sway=-3,high=-3,ringX=337,ringY=194,spin=.47;
 const potX=768,potY=424,bowlX=462,bowlY=442,ox=160,oy=314;
 const dock=[[689,251],[793,225]];
 function others(){return [0,1,2].filter(x=>x!==choice)}
 function lead(){
   tip(!charged?'把泡泡棒蘸一蘸':L===1?'按住小水獭，吹大泡泡':L===2?'换三种棒吹泡泡':'点水獭吹泡泡')
 }
 function popAt(x,y,r,ambient=false){
   burst(x,y,['#b5ffff','#fff8dc','#ffd2ef'][choice],ambient?6:16);
   sound('pop');for(let j=0;j<9;j++){let a=j*2.4;floaters.push({x:x+r*Math.cos(a)*.75,y:y+r*Math.sin(a)*.75,vx:120*Math.cos(a),vy:108*Math.sin(a)-42,life:.42})}
 }
 function sphere(x,y,r,ambient=false){
   if(r<1)return;
   c.save();c.translate(x,y);c.scale(r,r);
   let g=c.createRadialGradient(-.07,-.15,.05,0,0,1);
   ['#f4fff506','#92fff714','#8cf2ff37','#c596ff5c','#fffbebaa'].forEach((v,i)=>g.addColorStop([0,.5,.8,.945,1][i],v));
   oval(0,0,1,1,g,'#dbfeffac',.018);
   const arc=(a,b,rr,width,col)=>{c.beginPath();c.arc(0,0,rr,a,b);c.lineWidth=width;c.strokeStyle=col;c.stroke()};
   let cols=['#ffe890','#eeffaf','#9affc9','#93fdff','#87a8ff','#fd95fd','#ffe39c'];
   let gg=c.createConicGradient?c.createConicGradient(time*.65+x*.002,0,0):c.createLinearGradient(-1,0,1,0);cols.forEach((s,j)=>gg.addColorStop(j/6,s));
   c.lineCap='round';c.globalAlpha=.78;arc(0,6.28,.955,.065,gg);c.globalAlpha=.51;arc(1.08,2.1,.84,.12,gg);arc(3.65,5.85,.83,.19,gg);
   c.globalAlpha=.96;arc(3.43,4.21,.88,.067,'#fffefa');arc(4.33,4.52,.88,.055,'white');arc(.63,1.27,.905,.039,'#fffcf7');
   oval(-.54,-.44,.108,.085,'#ffffffea');oval(-.38,-.59,.05,.045,'white');
   c.restore()
 }
 function addBubble(x,y,r,vx,vy,free=true){
  if(bubbles.length>=44)bubbles.shift();bubbles.push({x,y,r,vx,vy,age:0,phase:Math.random()*6.28,free})
 }
 for(let j=0;j<5;j++)addBubble([620,523,884,402,582][j],[173,239,185,133,309][j],[31,46,17,12,9][j],j*2,-7-4*j,false);
 function wet(){
  if(time-dipAt<.62)return;
  dipAt=time;dipping=true;charged=false;tip('蘸一层薄薄的膜');sound('drop')
 }
 const radiusFor=duration=>clamp(32+duration*55,38,96);
 function blow(duration){
  if(!charged){wet();return}
  jet=time;bounce=time;charged=false;
  let radius=radiusFor(duration);
  sound('whoosh');
  addBubble(ringX+radius*.82,ringY+3,radius,91,-29);
  for(let k=0;k<4;k++)addBubble(ringX+18,ringY-16+k*10,7+k*3.8,40+k*30,-14-k*10);
  used.add(choice);
  if(L===0)win('泡泡飞起来了！');
  if(L===1){if(radius>=71)win('吹出大泡泡啦！');else tip('再蘸一次，按久一点')}
  if(L===2){if(used.size===3)win('三种棒，都能吹圆泡泡！');else tip('换一根棒，再蘸一下')}
 }
 function select(i){
  choice=i;sway=time;dipping=false;charged=false;hand=null;dipAt=-2;sound('click');lead()
 }
 function target(x,y){
  if(dist(x,y,ringX,ringY)<84||dist(x,y,ringX-46,ringY+84)<53)return 'wand';
  if(dist(x,y,ox,oy)<138)return 'otter';
  if(y>365&&Math.abs(x-bowlX)<181)return 'bowl';
  if(dist(x,y,...dock[0])<57)return 0;
  if(dist(x,y,...dock[1])<57)return 1;
  if(x>630&&x<891&&y>290&&y<494)return 'mug';
  return 'air'
 }
 function down(x,y){
   if(time-dipAt<.75)return;
   let k=target(x,y);
   if(k==='bowl'){wet();return}
   if(k==='mug'){select((choice+1)%3);return}
   if(typeof k==='number'){
    const [u,v]=dock[k];
    select(others()[k]);
    hand={k:'pick',x,y,at:time,u,v,dx:0,dy:0};return
   }
   if(k==='otter'&&!charged){bounce=time;wet();return}
   if(k==='air'){
    let j=bubbles.length-1;
    while(j>=0&&dist(x,y,bubbles[j].x,bubbles[j].y)>bubbles[j].r+14)j--;
    if(j>=0){let b=bubbles.splice(j,1)[0];popAt(b.x,b.y,b.r);return}
    for(let i=0;i<3;i++)addBubble(x+12*i,y-i*6,8+i*5,5+i*11,-30-14*i,false);sound('soft');
    return
   }
   hand={k,x,y,at:time,dx:0,dy:0};if(k==='otter')bounce=time
 }
 function move(x,y){if(hand){hand.dx=x-hand.x;hand.dy=y-hand.y}}
 function up(x,y){
   if(!hand)return;move(x,y);
   let {dx,dy,k,at}=hand;hand=null;
   if(k==='pick'){
     if(Math.hypot(dx,dy)>12&&y>315&&Math.abs(x-bowlX)<180)wet();
     return
   }
   if(k==='otter'||charged){
      if(k==='wand'&&y>360&&Math.abs(x-bowlX)<182){wet();return}
      blow(Math.max(time-at,Math.hypot(dx,dy)/232));return
   }
   if(Math.hypot(dx,dy)<17||(y>305&&Math.abs(x-bowlX)<205))wet();
   else tip('往小碗里蘸一蘸')
 }
 function draw(t,dt){
  let a=t-dipAt,j=t-jet,hop=Math.max(0,1-(t-bounce)*2.3);
  for(let i=0;i<10;i++){
    const gl=(Math.sin(t*2.2+i*14)+1)*.5;
    oval(395+(i*41)%216,291+(i*17)%70,2+gl*5,1,'rgba(250,255,255,'+gl*.76+')')
  }
  shadow(ox,476,147,32,.5);art('otter',ox,oy+5+Math.sin(2*t)*2-20*Math.sin(hop*Math.PI),285,330,.025*Math.cos(t*2)-hop*.06);
  if(hop>.12){
    for(let i=0;i<3;i++)line(265+i*6,226+i*10,278+Math.sin(hop*3.14)*33,219+i*12,'#fff9dcda',3)
  }
  shadow(potX,487,130,22,.5);
  const extra=others();
  extra.forEach((k,i)=>{
    let [x,y]=dock[i];let r=(i?1:-1)*.29+Math.sin(21*(t-sway))*.15*Math.max(0,1-(t-sway)*2);
    art(wands[k],x-49*Math.sin(r),y+50,k===2?100:105,190,r);
    if(L===2&&used.has(k)){oval(x,y,18,18,'#22775d','#fff4c5',3);label('✓',x,y-1,23,'#fff')}
  });
  art('cup',potX,potY,182,145);
  shadow(bowlX,491,163,23,.5);
  art('bowl',bowlX,427,288,137);
  let imm=a<.75?Math.sin(Math.PI*a/.75):0;
  if(a>=.75&&dipping){dipping=false;charged=true;lead()}
  let dragging=hand?.k==='wand'||hand?.k==='pick';
  if(dragging){ringX=clamp((hand.u??337)+hand.dx,80,860);ringY=clamp((hand.v??194)+hand.dy,112,439);spin=clamp(.4-hand.dx*.004,-.7,1.1)}
  else{ringX=337+imm*122;ringY=194+4*Math.sin(1.9*t)+imm*202;spin=.48-.025*Math.cos(t*2)+imm*2.52}
  let W=choice===2?133:150,H=242,off=54;
  c.save();c.translate(ringX,ringY);c.rotate(spin);if(charged){
   c.beginPath();
   if(choice===2)c.arc(0,0,53,0,Math.PI*2);
   else for(let k=0;k<(choice?3:10);k++){
     let ang=choice?Math.PI/2+Math.PI*2*k/3:-Math.PI/2+Math.PI*k/5;
     let r=choice?71:k%2?34:67;c.lineTo(Math.cos(ang)*r,Math.sin(ang)*r)
   }
   c.closePath();c.fillStyle=grad(-55,-50,54,54,'#a9fff49e','#cb9bffb5','#ffedd3ae','#c4ffefb3');c.fill();
   c.save();c.clip();line(-76,28,6,-67,'#ffffff8a',12);line(-65,35,10,-54,'#fffef7aa',3);c.restore()
  }
  art(wands[choice],0,off,W,H);c.restore();
  if(a>.24&&a<.55){
   for(let k=0;k<8;k++)sphere(419+k*12,413-30*Math.sin(k*3)-Math.sin(a*8)*12,5+k%3*4,true)
  }
  if(hand&&charged){
   let r=radiusFor(Math.max(t-hand.at,Math.hypot(hand.dx,hand.dy)/232));
   if(L===1&&!won){
    oval(ringX+r*.76,ringY,71,71,null,r>=71?'#baffb0':'#fffbd7cb',3);
    tip(r>=71?'松手，放飞！':'再吹大一点')
   }
   sphere(ringX+r*.76,ringY,r)
  }
  if(j>=0&&j<.65)for(let i=-1;i<=1;i++){
    let x=ringX+25+j*154,y=ringY+i*(22+j*17);
    line(x,y,x+31,y-5,'rgba(255,255,248,'+(1-j/.65)*.8+')',3)
  }
  bubbles=bubbles.filter((b,i)=>{
    b.age+=dt;b.x+=b.vx*dt+Math.sin(t*1.95+b.phase)*dt*12;b.y+=b.vy*dt;
    b.vx*=Math.exp(-.6*dt);b.vy=Math.max(-55,b.vy-3*dt);
    if(b.y<-b.r||b.age>9)return false;
    sphere(b.x,b.y,b.r);return true
  });
  if(bubbles.length<4&&t-high>1.5){high=t;addBubble(426+Math.random()*200,331,12+Math.random()*13,16,-28,false)}
  floaters=floaters.filter(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*238;p.life-=dt;if(p.life<0)return false;oval(p.x,p.y,4*p.life,6*p.life,'#f5fcfe');return true});
  if(a>.8&&!won&&!hand){
    if(charged)ring(183,260,33);
    else if(L===2&&used.has(choice)){let k=extra.findIndex(e=>!used.has(e));if(k>=0)ring(...dock[k],31)}
    else ring(337,194,35,458,409)
  }
 }
 lead();
 return {draw,down,move,up,cancel(){if(hand)lead();hand=null},focus(x,y){return target(x,y)!=='air'||bubbles.some(b=>dist(x,y,b.x,b.y)<b.r+14)}}
}

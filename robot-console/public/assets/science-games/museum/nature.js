(()=>{
const {abs,sin,cos,hypot,atan2,round,sqrt,min,max,pow,exp}=Math;
function at(x,y,a,fn,s=1){c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);fn();c.restore()}
function shape(d,f,s,w=2){let p=new Path2D(d);if(f){c.fillStyle=f;c.fill(p)}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}}
function ramp(x,y,r,stops){let g=c.createRadialGradient(x,y,0,x,y,r);stops.forEach(([n,col])=>g.addColorStop(n,col));return g}
function ring(x,y,r,a,b,col,w=3){c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.stroke()}
function shine(x,y,r,col='#fff8b0'){at(x,y,0,()=>shape('M0 -1 Q.1 -.1 .85 0 Q.1 .1 0 1 Q-.1 .1 -.85 0 Q-.1 -.1 0 -1',col),r)}
function check(x,y){oval(x,y,18,18,'#088767','#fff9dc',2);line([[x-8,y],[x-2,y+6],[x+9,y-7]],'#fff',4)}
const ping=(f=720)=>tone(f,.15,'sine',.052,f*1.55);
games[21]=L=>{
 const targets=[[568,245],[396,255],[402,273]],goal=targets[L];
 let drops=[[[235,298,48]],[[244,318,49],[564,217,39]],[[220,242,40],[477,134,33],[568,344,35]]][L].map(([x,y,r])=>({x,y,r,vx:0,vy:0,age:2}));
 let focus=null,point=null,splashes=[],still=0;
 function ripple(x,y){splashes.push({x,y,t:0})}
 function down(x,y){
   if(x>777||y>489){ripple(x,y);tone(480,.19,'sine',.045,900);if(y<225&&drops.length<6){let p={x:540,y:154,r:22,vx:-60,vy:95,age:0};drops.push(p)}return}
   point=[x,y];focus=drops.find(d=>dist(x,y,d.x,d.y)<d.r+23)||null;ripple(x,y);
   if(focus){focus.vx=focus.vy=0;focus.age=0}
 }
 function guide(x,y){
   if(!point)return;
   point=[x,y];
   if(focus){
    const d=dist(focus.x,focus.y,x,y),n=clamp(Math.ceil(d/16),1,74),x0=focus.x,y0=focus.y;
    for(let j=1;j<=n;j++){focus.x=x0+(x-x0)*j/n;focus.y=y0+(y-y0)*j/n;contain(focus);merge()}
   }
 }
 function release(x,y){if(point){
   if(focus){guide(x,y);focus.vx=0;focus.vy=0;contain(focus);merge()}
   else for(const d of drops){d.vx+=(x-d.x)*.83;d.vy+=(y-d.y)*.83}
   focus=null;point=null}}
 function contain(d){
  let u=(d.x-405)/(349-d.r*.65),v=(d.y-259)/(198-d.r*.63),nn=hypot(u,v);
  if(nn>1){d.x=405+(d.x-405)/nn;d.y=259+(d.y-259)/nn;
   const f=max(0,d.vx*u+d.vy*v)/nn;d.vx-=1.4*f*u/nn;d.vy-=1.4*f*v/nn;
   if(f>60){ripple(d.x,d.y);ping(380)}
  }
 }
 function merge(){
   for(let i=0;i<drops.length;i++)for(let j=drops.length-1;j>i;j--){
    let d=drops[i],b=drops[j];if(dist(d.x,d.y,b.x,b.y)>(d.r+b.r)*.96)continue;
    let mass=d.r**3+b.r**3;for(let k of ['x','y','vx','vy'])d[k]=(d[k]*d.r**3+b[k]*b.r**3)/mass;
    d.age=0;d.r=Math.cbrt(mass);drops.splice(j,1);if(focus===b)focus=d;
    ripple(d.x,d.y);ping(490)
   }
 }
 function water(d,t){
  const {x,y,r}=d;
  const wiggle=1+.10*sin(19*d.age)*exp(-d.age*3.4);
  oval(x+8,y+r*.48,r*.99,r*.48,'#10372860');
  c.save();c.translate(x,y);c.scale(wiggle,.88/wiggle);
  c.beginPath();c.arc(0,0,r,0,TAU);c.clip();const s=imgs.bg21;
  c.drawImage(s,(x-r*.68)*s.width/960,(y-r*.68)*s.height/540,1.36*r*s.width/960,1.36*r*s.height/540,-r,-r,2*r,2*r);
  let gr=c.createLinearGradient(0,-r,0,r);[['0','#b5fcff50'],['.28','#082b2cb0'],['.55','#1b796949'],['.84','#caffbdc7'],['1','#fefff8']].forEach(([j,v])=>gr.addColorStop(+j,v));oval(0,0,r,r,gr);
  oval(0,0,r,r,ramp(0,r*.13,r*1.1,[[0,'#a5fffd00'],[.7,'#14372700'],[.92,'#00332855'],[1,'#fffedaee']]),'#f4ffffdd',3);
  at(-.37*r,-.55*r,-.59,()=>oval(0,0,r*.24,r*.086,'#fff'));
  oval(-r*.67,-r*.25,2.8,3.2,'#fff');ring(0,0,r*.91,.34,1.14,'#fffadb',r*.055);c.restore();
  if(d===focus)halo(x,y,r+5)
 }
 return {help:['按住荷叶边缘，水珠会滚向手指。也能直接拖动水珠，送到金圈里。','把两颗水珠碰在一起。试试轻按荷叶，或拖动一颗去找另一颗。','先把水珠合在一起，再把大水珠停在叶心的金圈里。点蜻蜓还会落下小水滴。'][L],down,move:guide,up:release,cancel(){point=focus=null},draw(t,dt){
   if(L!==1&&!won){
    c.save();c.setLineDash([7,7]);c.lineDashOffset=-t*10;oval(...goal,56,45,'#ffe58219','#fff1aa',3);c.restore();shine(goal[0],goal[1],13+sin(t*3)*2)
   }
   for(let d of drops){
    d.age+=dt;
    if(point&&focus===d){d.x=point[0];d.y=point[1];d.vx=d.vy=0}
    else{
     if(point&&!focus){d.vx+=(point[0]-d.x)*16*dt;d.vy+=(point[1]-d.y)*16*dt}
     d.vx*=exp(-dt*(point?6:3.6));d.vy*=exp(-dt*(point?6:3.6));d.x+=d.vx*dt;d.y+=d.vy*dt}
    contain(d)
   }
   merge();
   splashes=splashes.filter(p=>p.t<1);for(let p of splashes){p.t+=dt;c.save();c.globalAlpha=max(0,1-p.t);oval(p.x,p.y,12+p.t*73,6+p.t*33,null,'#fcffdd',2);c.restore()}
   for(let d of drops)water(d,t);
   let d=drops[0];
   if(!point&&drops.length===1&&(L===1||dist(...goal,d.x,d.y)<48)&&hypot(d.vx,d.vy)<46){still+=dt;if(still>.28)win()}else still=0
 }}
};
games[22]=L=>{
 const cream='#fff1cf',red='#cf2e15',blue='#053085',sea='#07888b',black='#161c20',yellow='#ffb303';
 const bases=[[193,183],[472,151],[770,188]],dest=[[182,449],[491,373],[790,430]],order=[[0,1,2],[2,0,1],[1,2,0]][L];
 let birds=order.map((k,i)=>({k,x:bases[i][0],y:bases[i][1],base:bases[i],hit:false,swing:0,peck:0}));
 let drag=null,selected=null,jump=0,choice=0,meal=-1;
 const goal=[[0],[1,2],[0,1,2]][L];
 function bird(b,t){let k=b.k,color=[red,sea,blue][k],u=sin(12*t),a=b.peck>0?sin(b.peck*PI)*.36:0;
 at(b.x+sin(b.swing*27)*b.swing*17,b.y+sin(t*3+k)*(k===1?9:3),a,()=>{
 if(selected===b)oval(0,0,111,94,'#ffffffa6',color,3);
 if(k!==1){
  for(let x of [-30,18]){line([[x,44],[x,90],[x+20,90]],'#f29818',11)}
  shape('M-46 4 L-127 -42 L-117 5 Z',color);
  if(k===0)oval(-14,0,80,74,color);
  else shape('M-113 -16L28 -16L24 -64Q76 -65 78 -6C80 98 -105 103 -113 -16',color)
  at(-24,-16,u*.12,()=>shape('M-54 0 Q0 89 51 0Z',cream));
 }else{
  shape('M-19 6L-93 67L-60 80L13 14Z',sea);
  oval(-10,0,62,34,sea);
  at(-22,7,u*.38,()=>{shape('M0 0Q-80 -12 -93 -99Q-22 -90 0 0','#026876');shape('M0 0Q-87 9 -122 -65Q-36 -66 0 0','#56baba')})
 }
 oval(52,-20,44,44,color);
 const ex=66,ey=-21;oval(ex,ey,23,23,cream);oval(ex+5,ey+3,10,sin(t*2.2+k)>.986?1:10,black);
 if(k===0)shape('M83 -2 L120 38 L65 23Z',yellow);
 if(k===1)shape('M91 -17 L178 5 L90 -9Z',black);
 if(k===2)shape('M79 -3 Q99 24 130 28 L122 54 Q73 49 60 20Z','#fb8814');
 if(b.hit)check(-63,-60)
 },k===1?.85:.93)}
 function feed(b,k){selected=null;drag=null;
 if(k===b.k){b.hit=true;b.peck=1;meal=k;ping();if(birds.filter(v=>goal.includes(v.k)).every(v=>v.hit))win()}
 else{b.swing=1;tone(240,.15,'sine',.04,160)}
 }
 function spot(x,y){return dest.findIndex(([px,py])=>dist(x,y,px,py)<125)}
 return {help:['把短粗嘴的小鸟拖到葵花籽边，试试谁能啄开种子。也可以先点鸟，再点食物。','把细长嘴的鸟带到花前，把扁嘴的鸭子带到浅水边。','三只鸟换了位置。看看它们的嘴，给每一只找到合适的食物。'][L],
 down(x,y){let k=spot(x,y);if(k>=0&&selected){feed(selected,k);return}
 let b=birds.find(q=>dist(q.x,q.y,x,y)<125);if(b){drag=selected=b;ping(380)}else if(k>=0){choice=1;meal=k}},
 move(x,y){if(drag){drag.x=clamp(x,80,860);drag.y=clamp(y,90,447)}},
 up(x,y){if(drag){let k=spot(x,y);if(k>=0)feed(drag,k);drag=null}},
 cancel(){drag=selected=null},
 draw(t,dt){
 rr(0,0,960,540,0,cream);
 oval(148,547,248,93,'#79a327');oval(355,566,212,87,'#679f42');
 for(let i=0;i<7;i++){oval(613+66*i,514+5*sin(3*t+i),53,66,'#008ad0');oval(613+66*i,548,50,48,blue)}
 choice=max(0,choice-dt);let eaten=birds.find(b=>b.peck>0);
 dest.forEach(([x,y],k)=>at(x,y+(k===meal?sin(16*choice)*choice*7:0),0,()=>{
 if(!k)for(let i=0;i<3;i++)at(i*48-52,10-(i%2)*25,i*.8-.35,()=>{oval(0,0,20,37,black);oval(0,0,7,37,cream);oval(0,0,4,37,black)},eaten?.k===0?.77:1);
 if(k===1){
 line([[0,148],[0,0]],'#348032',12);shape('M0 133Q-59 126 -79 66Q-4 66 0 133M0 104Q15 49 78 38Q79 106 0 104','#3d8c32');
 for(let i=0;i<3;i++)oval(-42+i*42,-1-14*(i%2),37,40,'#f22f18');shape('M-78 0Q0 135 78 0Z','#e81f12');oval(0,-3,23,24,yellow)}
 if(k===2)for(let i=0;i<6;i++)oval(-95+33*i,24+10*sin(i+t*2),14,8,'#b7d041');
 if(goal.includes(k)&&!birds.some(v=>v.k===k&&v.hit)) {c.setLineDash([6,9]);oval(0,0,99+sin(4*t)*3,62,null,'#785217a0',3);c.setLineDash([])}
 }));
 for(let b of birds){b.swing=max(0,b.swing-dt*2);b.peck=max(0,b.peck-dt*1.4);
 if(b!==drag){const f=1-exp(-dt*9),[x,y]=b.peck>.26?[dest[b.k][0]-99,dest[b.k][1]-70]:b.base;b.x+=(x-b.x)*f;b.y+=(y-b.y)*f;bird(b,t)}}
 if(drag)bird(drag,t)
 }}
};

games[23]=L=>{
 let balls=(L===2?[[527,180],[807,229]]:[[672,197]]).map(([x,y],i)=>({x,y,q:0,vx:0,vy:0,i}));
 let drag=null,lastx=0,lasty=0,pull=0,observed=false,closed=false,chargeSeen=false,flash=0,away=0;
 const radius=L===2?72:91;
 function balloon(b,t){
  const s=radius/100;
  at(b.x,b.y,0,()=>{
    c.save();c.beginPath();c.moveTo(0,112);c.bezierCurveTo(-24+9*sin(t*3),151,25,181,2,227);c.strokeStyle='#1e1723';c.lineWidth=3;c.stroke();c.restore();
    let a=b.i?'#3cbbf5':'#f52834',bb=b.i?'#0954be':'#b0082e';
    shape('M0 101l-11 21h22z',a,'#171322',4);
    let blob='M0 111 C-42 110 -101 58 -101 -18 C-101 -138 95 -145 101 -25 C106 44 48 111 0 111Z';
    shape(blob,ramp(-28,-38,170,[[0,b.i?'#70edff':'#ff5553'],[.46,a],[.84,bb],[1,a]]),'#211626',5);
    c.save();c.clip(new Path2D(blob));for(let row=0;row<9;row++)for(let j=-13;j<=13;j++)oval(j*8+row%2*4,102-row*7,3.2-row*.28,3.2-row*.28,'#1c123764');c.restore();
    shape('M-74 -47Q-50 -96 -4 -86Q8 -79 -10 -74Q-47 -68 -61 -45Q-72 -31 -74 -47','#ffeecf');oval(-76,-23,7,9,'#fff6db');
    if(b.q>0)for(let i=0;i<Math.ceil(b.q*6);i++){let u=i*TAU/6+t*.35;shine(124*cos(u),127*sin(u),9+3*sin(5*t+i),'#fff')}
   },s);
   if(L>0&&b.q<1&&b!==drag){ring(b.x,b.y,radius+10,PI*.5,PI*2.5,'#fff9e8',5);if(b.q)ring(b.x,b.y,radius+10,PI*.5,PI*(.5+b.q*2),'#007484',6)}
 }
 function shift(x,y){
  if(!drag)return;
  if(L>0&&y>348&&x<480){
   let before=drag.q;drag.q=min(1,drag.q+dist(x,y,lastx,lasty)/282);
   if(before<1&&drag.q===1){flash=.65;ping(1070)}
   else if(Math.floor(before*5)!==Math.floor(drag.q*5))tone(114,.045,'triangle',.07,256)
  }
  drag.x=clamp(x,radius,960-radius);drag.y=clamp(y,90,439);lastx=x;lasty=y
 }
 return {help:['先把红气球移到头发旁边，停一下。再拖开，看看没摩擦时头发动不动。','把气球拖到条纹衣袖上来回蹭，直到出现一圈星光。再举到头发上方，观察头发的变化。','两只气球分别在衣袖上蹭出一圈星光，再把它们拉到一起，松开手看它们怎样分开。'][L],
 down(x,y){drag=balls.slice().sort((a,b)=>dist(x,y,a.x,a.y)-dist(x,y,b.x,b.y))[0];drag.vx=drag.vy=0;lastx=x;lasty=y;shift(x,y)},
 move:shift,up(x,y){shift(x,y);drag=null},cancel(){drag=null},
 draw(t,dt){
   flash=max(0,flash-dt);
   if(L&&balls.some(b=>b.q<1)){
     c.setLineDash([10,8]);rr(62,422,333,70,28,'#fff7aa30','#fff8c1',5);c.setLineDash([]);
     const x=221+53*sin(t*3);line([[x-30,457],[x+30,457]],'#1a1a31',5);for(let d of [-1,1])line([[x+19*d,445],[x+32*d,457],[x+19*d,469]],'#1a1a31',5)
   }
   const b=balls.reduce((p,q)=>q.q>p.q?q:p),near=dist(b.x,b.y,252,211);
   if(near<190&&b.y<280)observed=true;
   if(!L&&observed&&near>301)win();
   const power=clamp((314-near)/133,0,1)*b.q*(b.y<242?1:0);pull+=(power-pull)*(1-exp(-dt*9));
   if(L===1&&b.q>=1&&pull>.65)win();
   if(pull>.02)for(let k=0;k<24;k++){
    const x=143+k*6.5,y=207+((x-228)/17)**2,a=atan2(b.y-y,b.x-x),q=pull*(70+26*sin(k*34)),hx=x+q*cos(a),hy=y-q*(.99-.16*sin(a));
    c.beginPath();c.moveTo(x,y+5);c.quadraticCurveTo(x-23+9*cos(k+t*3),y-38,hx,hy);c.strokeStyle=k%6?'#100d20':'#175697';c.lineWidth=k%5?3:4;c.lineCap='round';c.stroke()
   }
   if(!L&&!observed||L===1&&balls[0].q===1)halo(236,182,45);
   if(!L&&observed&&!won){const x=691+sin(6*t)*12;line([[x-97,173],[x,173],[x-26,149]],'#171325',7);line([[x,173],[x-26,197]],'#171325',7)}
   if(L===2){
     let [a,b]=balls,d=dist(a.x,a.y,b.x,b.y),ux=d?(a.x-b.x)/d:-1,uy=d?(a.y-b.y)/d:0;
     if(a.q*b.q===1){
       if(d<220)closed=true;
       if(closed&&drag===null&&d<325){for(const o of balls){const f=(o===a?1:-1)*(334-d)*18*dt;o.vx+=ux*f;o.vy+=uy*f}}
       if(closed&&drag===null&&d>=293){away+=dt;if(away>.17)win()}
     }
     for(const o of balls)if(o!==drag){
       o.vx*=exp(-4*dt);o.vy*=exp(-4*dt);o.x=clamp(o.x+o.vx*dt,75,885);o.y=clamp(o.y+o.vy*dt,86,445);
       if(o.x===75||o.x===885)o.vx*=-.4;if(o.y===86||o.y===445)o.vy*=-.4
     }
     if(closed&&!won&&!drag&&d<290){a.vx+=(a.x<b.x?-1:1)*dt*410;b.vx+=(a.x<b.x?1:-1)*dt*410}
   }
   for(let b of balls)if(drag!==b)balloon(b,t);
   if(drag)balloon(drag,t)
 }}
};
games[24]=L=>{
 const pics=['spring','summer','cover24','winter'],order=[2,0,3,1],names=['春','夏','秋','冬'],cols=['#588944','#257047','#b96217','#347eaa'];
 let cur=0,prev=0,mix=1,swipe=-1,seen=new Set(),shots=[],placed=[],flash=0,held=null,bad=0;
 function change(next){if(next!==cur){prev=cur;cur=next;mix=0;tone(260+cur*90,.07,'sine',.04,460)}seen.add(next)}
 function photo(){
   if(L===2)return;flash=.22;ping(360);if(!shots.includes(cur))shots.push(cur);
   if(L===1&&shots.length===4)win()
 }
 function thumb(i,x,y,w,h,border){
   rr(x-w/2-4,y-h/2-4,w+8,h+8,9,border);c.save();c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,5);c.clip();art(pics[i],x,y,w,h);c.restore()
 }
 function put(i){
   if(i!==placed.length){bad=.5;tone(230,.15,'sine',.045,134);return}
   placed.push(i);change(i);ping();if(placed.length===4)win()
 }
 const pick=x=>clamp(round((x-209)/181),0,3);
 return {help:['滑动下方的圆点看四季，再回到秋天。点树冠也能换季，点树干可以拍照。','拖动时间轴换季。每个季节都按一下相机或点树干，收齐四张照片。','从春天开始，依次点下方照片，或把照片拖进上方相册，排好四季。'][L],
 down(x,y){
   if(L===2){if(y>=346){let n=order[clamp(Math.floor((x-58)/211),0,3)];if(!placed.includes(n))held={i:n,x,y}}return}
   if(y>=398&&x<791){swipe=1;change(pick(x))}
   else if((x>791&&y>344)||dist(x,y,398,347)<86)photo();
   else change((cur+1)%4)
 },move(x,y){if(swipe===1)change(pick(x));if(held){held.x=x;held.y=y}},up(){if(held)put(held.i);held=null;swipe=-1},cancel(){swipe=-1;held=null},
 draw(t,dt){
  mix=min(1,mix+dt*3.3);bad=max(0,bad-dt);flash=max(0,flash-dt);
  if(won&&L===2){const n=Math.floor(t/1.8)%4;if(n!==cur)change(n)}
  if(mix<1)art(pics[prev],480,270,960,540);c.globalAlpha=mix;art(pics[cur],480,270,960,540);c.globalAlpha=1;
  for(let i=0;i<(cur===2?15:cur===3?42:8);i++){
   let x=(i*83+47*sin(t+i)+t*21)%972,y=(i*39+t*(cur===3?39:68)+16*sin(i+t*.75))%458;
   if(cur===3)oval(x,y,2,2,'#fffd');else at(x,y,t+i,()=>{shape('M0 4 Q-5 3 -10 -6 Q-1 -13 9 -6L0 4',cur===2?'#fbc221dc':'#b2e6748c');line([[0,2],[2,10]],'#927127',1)})
  }
  if(!L&&seen.size>=4&&cur===2&&mix>.85)win();
  if(L===2){
   rr(51,85,858,126,23,'#3e301e65');
   for(let j=0;j<4;j++){
    let x=164+211*j;
    if(placed.includes(j))thumb(j,x,148,177,99,'#fffbeb');
    else{rr(x-87,100,174,95,14,'#fbf9eead');txt(names[j],x,148,33,cols[j])}
    let k=order[j];if(!placed.includes(k)&&held?.i!==k)thumb(k,x+(bad?sin(t*39)*5:0),422,175,99,'#fff7e0')
   }
   if(held)thumb(held.i,held.x,held.y,186,105,'#fbce65')
  }else{
   rr(129,431,705,76,34,'#fffbebf5');line([[209,470],[752,470]],'#d5b798',5);
   for(let i=0;i<4;i++){let x=209+181*i;oval(x,470,cur===i?33:24,cur===i?33:24,cols[i],cur===i?'#ffce64':'#fff8d4',4);txt(names[i],x,470,cur===i?29:21);if(seen.has(i)&&!L)check(x+26,444)}
   oval(860,470,46,46,'#194a4f','#fffeee',4);rr(834,454,52,36,8,'#fff7cf');rr(846,448,18,9,2,'#fff7cf');oval(860,471,12,12,'#194a4f');
   shots.forEach((k,i)=>thumb(k,90+i*110,122,95,57,'#fffbee'));
   if(flash)c.fillStyle='rgba(255,255,255,'+flash*3+')',c.fillRect(0,0,960,540)
  }
 }}
};

games[25]=L=>{
 const source=[489,189];let fishX=L===1?622:807,fishY=206;
 let echoes=[],wave=null,sel=false,trail=[],test=0,tip=0,error=0,spark=0,phase=0,answer=0;
 let goals=[842,601];if(L===2&&Math.random()>.5)goals.reverse()
 function cast(){
   if(wave)return;
   if(L===2)fishX=goals[test];
   const d=dist(...source,fishX,fishY);
   wave={d,u:0,x:fishX,y:fishY};spark=.3;tone(970,.124,'sine',.045,1760)
 }
 function fish(x,y,scale,alpha){
  c.save();c.globalAlpha=alpha;c.shadowBlur=21;c.shadowColor='#ff9521';
  at(x,y,0,()=>{
   shape('M26 -4 Q55 -14 60 -24 Q53 0 60 22 Q37 15 26 4Z','#fe9008','#ffdc61',2);
   shape('M-48 2Q-25 -41 20 -27L38 -2Q11 41 -48 2Z','#ffb613','#fff287',2.5);
   shape('M-17 -23 Q0 -5 -12 20L1 20Q18 -8 -5 -29Z M4 -28Q24 -5 10 17L20 13Q33 -8 16 -27Z','#bd4603');
   oval(-30,0,5.8,6.3,'#211849','#fffccd',2);oval(-31,-2,1.8,2,'white')
  },scale);c.restore()
 }
 function arc(x,y,r,u,col,alpha=1){
   c.save();c.globalAlpha=clamp(alpha,0,1);c.shadowBlur=21;c.shadowColor=col;
   ring(x,y,r,u-.56,u+.56,col,4);ring(x,y,r,u-.51,u+.51,'#fff',1);c.restore()
 }
 function choose(i){
   if(wave||echoes.length===0)return;
   if((goals[test]>740)===(i===1)){phase=.65;ping();if(test===1)win();else test=1}
   else{error=.55;tone(240,.12,'sine',.05,160)}
 }
 return {help:['点一下海豚，等蓝色声波碰到小鱼，再看金色回声回来。','点海豚测一次。把鱼群移远一些，再点一次。让下面两条亮线一长一短。','点海豚等回音，按亮线长短选近处或远处的鱼。再帮它找第二次。点海豚可以重听。'][L],
 down(x,y){if(wave||phase>0)return;
  if(x<538)cast();
  else if(L===2){if(!echoes.length)cast();else choose(x<726?0:1)}
  else{sel=true;fishX=clamp(x,595,866);fishY=clamp(y,135,313)}
 },move(x,y){if(sel){fishX=clamp(x,595,866);fishY=clamp(y,135,313)}},up(){sel=false},cancel(){sel=false},
 draw(t,dt){
   if(phase>0){phase-=dt;if(phase<=0&&!won)echoes=[]}
   spark=max(0,spark-dt);error=max(0,error-dt);
   if(!wave&&!won&&phase<=0)halo(433,212,43+3*sin(t*2));
   for(let i=0;i<24;i++){
     let x=(19+i*53+11*cos(t+i))%928,y=517-((i*29+t*(8+i%5*4))%420);
     oval(x,y,1.3+i%3,1.3+i%3,null,'#4ceaff66',1)
   }
   if(L<2||phase>0||won){
     fish(fishX,fishY+4*sin(t*3),.98,1);fish(fishX+38,fishY+60+6*sin(t*4),.7,.93);fish(fishX-4,fishY-65+6*cos(t*4),.79,.93)
     if(L===1&&!wave&&!won){line([[594,351],[866,351]],'#376fa8',3);oval(fishX,351,10,10,'#ffda71','#fff',2)}
   }else for(let i=0;i<2;i++){
     let x=609+i*237;fish(x,206+4*sin(t*2+i),.89,echoes.length?.62:.22);
     if(echoes.length){c.setLineDash([6,9]);oval(x,206,67+4*sin(t*2),60,null,error?'#ff8e91':'#96f9fb',2);c.setLineDash([]);txt(i?'远':'近',x,304,20,'#acf4fa')}
   }
   if(wave){
     let w=wave;w.u+=dt*397;let r=w.u,a=atan2(w.y-source[1],w.x-source[0]);
     if(L!==2){
       for(let j=0;j<3;j++){let rad=r-j*24;
        if(rad>1&&rad<w.d)arc(...source,rad,a,'#4efffc',1-j*.25);
        if(rad>w.d&&rad<2*w.d)arc(w.x,w.y,rad-w.d,a+PI,'#ffc331',1-j*.25)}
     }else if(r<90)arc(...source,r,a,'#52e4ff');
     if(r>=w.d*2){
       tone(1780,.18,'sine',.042,890);echoes.push(w.d);echoes=echoes.slice(-2);wave=null;
       if(!L||(L===1&&echoes.length>1&&abs(echoes[0]-echoes[1])>112))win()
     }
   }
   let logs=wave?[...echoes,wave.u/2].slice(-2):echoes;
   for(let j=0;j<logs.length;j++){
    let y=402+j*38,x=281+logs[j];
    line([[281,y],[681,y]],'#37538396',7);
    line([[281,y],[x,y]],wave&&j===logs.length-1?'#33edff':'#ffce4f',7);
    oval(x,y,8,8,'#fff')
   }
 }}
};
games[30]=L=>{
 let twin=L===2,shots=0,span=0,power=0,holding=false,pos=0,pushed=0,inAir=false,peaks=[],mark=false,elapsedJump=0,records=[],gate=-1,wait=0,fail=0,takeoff=0,hands=0;
 const ground=423,gravity=[611,102], worlds=['earth','bg30'];
 const vMin=156,vMax=222;
 function jump(){
  if(inAir||gate>=0)return;
  span=0;elapsedJump=0;shots++;inAir=true;
  takeoff=twin?216:vMin+(vMax-vMin)*power;
  if(L===1)takeoff=216;
  peaks=[];tone(240,.29,'sine',.074,740)
 }
 function sky(id,vx,y,scale){
   oval(vx,ground+4,(63-y/6)*scale,10*scale,'#271f4b68');
   art('astro',vx,ground-y-67*scale,147*scale,141*scale);
   if(y>10){c.save();c.setLineDash([4,7]);line([[vx-83,ground],[vx-83,ground-y]],id?'#ffdba7':'#fffbbf',3);c.restore()}
 }
 function launchpad(x,y){
  at(x,y,0,()=>{
   oval(0,5,40,39,'#803024');oval(0,0,40,39,holding?'#e8471c':'#ef5519','#fff2cd',4);
   line([[0,16],[0,-17]],'#fff8ed',7);line([[-14,-2],[0,-17],[14,-2]],'#fff8ed',7)
  })
 }
 function horizon(x,y,i){
   const co=i?'#fcbe4a':'#1c7488';rr(x-70,y-17,140,34,17,i?'#1d2747d9':'#144364e6');txt(i?'月球':'地球',x,y,19,i?'#ffdf8d':'#f3fff2')
 }
 return {help:['点宇航员或红色起跳键。等他落地后再点，或按住蓄力后松开，跳到两个不同的高度。','点宇航员在月球起跳。跳起时把左边的黄圈拖到头盔最高处，落地后也能调。','点起跳键，让两边以相同速度起跳，先落地时画面会暂停。点一下还在空中的宇航员。'][L],
 down(x,y){
   if(gate>=0){if(x>480){gate=-1;mark=true;ping()}else{fail=.56;tone(240,.14,'sine',.04,130)}return}
   if(L===1&&x<409){hands=1;pos=clamp(y,63,330);return}
   if(!inAir){holding=true;power=.05;pushed=0}
 },move(x,y){if(hands)pos=clamp(y,63,330)},up(x,y){if(hands){hands=0;return}if(holding){if(!L&&pushed<.16&&shots>0&&records.at(-1)<29)power=1;holding=false;jump()}},cancel(){hands=0;holding=false},
 draw(t,dt){
   if(!L||twin){c.save();if(twin){c.beginPath();c.rect(0,0,480,540);c.clip()}art('earth',480,270,960,540);c.restore()}
   if(twin){
    c.save();c.beginPath();c.rect(480,0,480,540);c.clip();art('bg30',480,270,960,540);c.restore();
    line([[480,0],[480,540]],'#ffefc8',4);horizon(238,85,0);horizon(722,85,1)
   }else horizon(480,86,L);
   fail=max(0,fail-dt);
   if(holding){pushed+=dt;power=clamp(pushed/.65,0,1)}
   if(inAir&&gate<0){
    elapsedJump+=dt*(L===0?.73:1.54);
    if(twin&&!mark&&elapsedJump>=takeoff*2/gravity[0]){elapsedJump=takeoff*2/gravity[0];gate=0;tone(120,.12,'triangle',.06,285)}
    if(elapsedJump>=2*takeoff/gravity[+!!L]){
      inAir=false;tone(170,.16,'triangle',.07,81);
      if(!L){const ht=takeoff**2/1222;records.push(ht);records=records.slice(-5);
        if(max(...records)-min(...records)>7)win();
        else if(shots>=2&&shots%2===0)power=1}
      if(twin&&mark)win()
    }
   }
   for(let i of (twin?[0,1]:[L])){
     let ht=inAir?max(0,takeoff*elapsedJump-gravity[i]*elapsedJump**2/2):0,x=twin?240+i*480:480;
     if(!peaks[i]||ht>peaks[i])peaks[i]=ht;
     let scale=twin?.91:L?.83:1.21;
     if(peaks[i]){let py=ground-peaks[i]-137*scale;line([[x-121,py],[x+121,py]],'#fff1aa',3);shine(x+119,py,8)}
     sky(i,x,ht,scale)
   }
   if(L===1){
     if(!pos)pos=301;let target=ground-216**2/(2*102)-137*.83;
     line([[336,66],[336,329]],'#fff9db7a',4);line([[336,pos],[450,pos]],'#ffce42',3);oval(336,pos,25,25,'#1d3356','#ffda6c',6);oval(336,pos,9,9,'#ffda6c');
     if(peaks[1]>224&&!hands&&abs(pos-target)<26)win();
   }
   if(!L){records.forEach((h,k)=>line([[326-k*16,ground],[326-k*16,ground-h*4]],'#ffe167',11));
     const p=holding?power:shots?(.5+.5*sin(4*t))*.95:0;
     ring(480,475,46,-PI*.5,-PI*.5+TAU*(.12+.88*p),'#fff7b7',6);
     if(!inAir&&!holding&&!won&&shots){let u=clamp((t%1.4)/.85,0,1);ring(480,475,52,-PI*.5,-PI*.5+TAU*u,'#154552',5);shine(480+52*sin(u*TAU),475-52*cos(u*TAU),10)}}
   if(!won&&gate<0&&!inAir)launchpad(480,475);
   if(gate>=0){halo(720,ground-70-max(0,takeoff*elapsedJump-gravity[1]*elapsedJump**2/2),86);if(fail)halo(720,260,110)}
   if(inAir&&gate<0)for(let j=0;j<2;j++)rr(467+17*j,464,9,28,4,'#fffcec')
 }}
};
})();

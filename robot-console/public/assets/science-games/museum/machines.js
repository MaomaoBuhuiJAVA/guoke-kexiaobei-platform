;(()=>{
const {hypot,atan2,cos,sin,abs,round,max,min,exp}=Math;
const ink='#663b26',gold='#ffcc65',cream='#fff5c6',dark='#172f46',teal='#008780';
const pop=(f=500)=>tone(f,.15,'sine',.055,f*1.4);
const near=(x,y,a,b,r)=>hypot(x-a,y-b)<r;
function grad(x,y,u,v,...colors){
 const g=c.createLinearGradient(x,y,u,v);colors.forEach((co,i)=>g.addColorStop(i/(colors.length-1),co));return g
}
function ring(x,y,r,co,w=3,from=0,to=TAU){
 c.beginPath();c.arc(x,y,r,from,to);c.lineWidth=w;c.strokeStyle=co;c.stroke()
}
function save(x,y,a,fn){c.save();c.translate(x,y);if(a)c.rotate(a);fn();c.restore()}
function check(x,y){
 oval(x,y,16,16,'#087b6b',cream,2);line([[x-7,y],[x-1,y+6],[x+8,y-6]],'#fff',4)
}
function plug(x,y,r=10){
 oval(x,y+2,r+2,r+2,'#64331d');oval(x,y,r,r,grad(x-r,y-r,x+r,y+r,'#fffba8','#ed9231','#ffe4a2'),'#8b5127',1.5);
 oval(x-2,y-3,r*.4,r*.28,'#fff8cd')
}
function arrow(x,y,a,s=1,col='#fff5c9'){
 save(x,y,a,()=>{c.scale(s,s);line([[-9,-13],[5,0],[-9,13]],'#532d2088',11);line([[-9,-13],[5,0],[-9,13]],col,7)})
}
function outline(x,y,r,t,col=cream){
 c.save();c.setLineDash([7,6]);c.lineDashOffset=-t*18;ring(x,y,r,'#20343666',6);ring(x,y,r,col,3);c.restore()
}
// 装船。卷盘可按升降方向滑，货物和摇把都能直接拖动。
games[27]=L=>{
 const navy='#031e3f',yellow='#ffd320',cx=213,cy=412,red='#fb2830';
 let y=[411,293,280][L],a=-2.3,drag=0,init,startY=0,history=[],ready=0,last=-1,done=false,warning=0,hx=0,hy=0;
 const goal=[289,360,417][L],tol=[16,12,7][L];
 function polygon(points,fill,stroke=navy,w=3.4){c.beginPath();for(let [x,y] of points)c.lineTo(x,y);c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=w;c.lineJoin='round';c.stroke()}
 function setY(value){
   let b=clamp(value,280,417);a+=(b-y)/36;y=b;
   let now=performance.now();history.push([now,y]);
   while(history.length>1&&now-history[0][0]>115)history.shift()
 }
 function move(x,z){
  if(drag===2)setY(startY+z-init);
  if(drag===1&&!near(x,z,cx,cy,10)){
    let b=atan2(z-cy,x-cx),d=atan2(sin(b-init),cos(b-init));
    setY(y+36*d);init=b
  }
 }
 return {
  help:['拖红箱子向上试试，也可以逆时针摇红把手。把箱底升到黄线处，松手停稳。','顺时针转摇把，或向下拉箱子。对齐黄色标线后松开，观察绳子变长。','轻轻把红箱子降到甲板。顺时针转动把手，临近甲板时减速，再放手。'][L],
  draw(t,dt){
   const sea=grad(0,144,0,428,'#00bfc2','#02bfc0');
   rr(582,144,126,239,0,sea);
   polygon([[560,384],[727,350],[727,376],[560,412]],'#005089',navy);line([[561,387],[726,352]],'#87d2f5',4)
   polygon([[563,397],[731,362],[731,400],[563,432]],'#ffdb73','#ffdb73',2);
   line([[569,396],[731,361]],navy,3);
   polygon([[581,418],[668,399],[701,417],[620,438]],'#072752',navy);
   // 卷盘遮住原画的静止手柄，中心和轴心重合。
   oval(cx,cy,78,78,navy);oval(cx,cy,72,72,'#12669a','#d1f9fd',3);
   for(let i=0;i<9;i++){let ang=a+i*TAU/9;line([[cx+cos(ang)*54,cy+sin(ang)*54],[cx+cos(ang)*65,cy+sin(ang)*65]],'#92eced',3)}
   const xh=cx+cos(a)*53,yh=cy+sin(a)*53;
   line([[cx,cy],[xh,yh]],navy,28);line([[cx,cy],[xh,yh]],red,20);oval(cx,cy,10,10,yellow,navy,3);oval(xh,yh,19,19,red,navy,4);oval(xh-3,yh-6,9,4,'#ff9894');
   if(!done&&drag!==1)outline(xh,yh,25,t);
   for(let i=0;i<6;i++){let z=t*.5+i*TAU/6;oval(644+37*cos(z+a*.5-t*.5),95+37*sin(z+a*.5-t*.5),3,3,'#ffffffaa')}
   if(last>0)line([[739,last],[758,last]],'#fff8cc',3);
   const ok=abs(y-goal)<=tol;
   rr(752,280,11,141,5,'#045574','#fff6da',2);rr(747,goal-tol,21,tol*2,7,'#ffd229',navy,2);
   line([[744,y],[765,y]],navy,7);line([[744,y],[765,y]],cream,3);
   c.save();c.setLineDash([7,6]);line([[549,goal],[743,goal]],'#493028',5);line([[549,goal],[743,goal]],yellow,3);c.restore();
   const top=y-123;
   line([[644,142],[644,top]],navy,15);line([[644,142],[644,top]],yellow,10);
   c.save();c.beginPath();c.rect(638,143,12,top-143);c.clip();
   for(let h=top;h>132;h-=14)line([[640,h],[648,h-5]],'#df8211',3);c.restore();
   save(644,y,0,()=>{
    oval(0,-123,12,12,yellow,navy,4);oval(0,-123,4,4,navy);
    polygon([[-58,-78],[10,-93],[58,-72],[-14,-56]],'#ff7660');
    polygon([[-58,-78],[-14,-56],[-14,0],[-58,-20]],'#e23031');
    polygon([[-14,-56],[58,-72],[58,-16],[-14,0]],'#f2423e');
    line([[-5,-11],[33,-54]],'#a5262e',6);line([[-54,-64],[-24,-17]],'#a5262e',4);
    for(let path of [[[-39,-15],[-39,-68],[0,-120]],[[39,-13],[39,-68],[0,-120]]]){line(path,navy,12);line(path,yellow,7)}
    if(!done&&drag!==2)arrow(5,ok?-117:(y>goal?-136:18)+3*sin(t*4),y>goal?-PI/2:PI/2,.8);
   });

   if(warning>0){warning-=dt;arrow(799,411,-PI/2,1,red)}
   if(ok&&!drag&&!done){ready+=dt;if(ready>.43){done=true;win()}}else ready=0;
   if(done)check(780,goal)
  },
  down(x,z){if(done)return;
   if(near(x,z,cx,cy,97)){drag=1;init=atan2(z-cy,x-cx)}
   else if((abs(x-644)<91&&z>118&&z<=y+30)||abs(x-756)<22&&z>=267){drag=2;init=z}
   if(drag){history=[[performance.now(),y]];last=startY=y;hx=x;hy=z;pop(260)}
  },move,
  up(x,z){
   if(drag){
    move(x,z);if(near(x,z,hx,hy,7))setY(y+(y>goal?-18:18));
    if(L===2&&y>409&&y-history[0][1]>55){setY(369);warning=.72;pop(155)}else pop(430)
   }
   drag=0
  },cancel(){drag=0}
 }
};
// 欧普艺术，以等弧长采样管束引导手指，允许手指短暂离开后从原处续画。
games[29]=L=>{
 const colors=['#e50051','#7211aa','#048e80'],pink='#ffcad9',ink2='#43206b',lemon='#ffe95e';
 let progress=0,drag=false,done=false,select=false,wrong=-1,pulse=0,passed=new Set(),peek=-1;
 function points(kind,r){
  const p=[];
  for(let i=0;i<=160;i++){
   let u=i/160,v=PI*u;
   if(kind===0)p.push([480-r*cos(v),421-(126+.96*r)*sin(v)]);
   if(kind===1){let h=r*.53;
    if(u<.28)p.push([306+(u/.28)*132-h*.72,394-h*.69-(u/.28)*130]);
    else if(u>.72)p.push([438-((u-.72)/.28)*132+h*.72,264+h*.69+((u-.72)/.28)*130]);
    else{let z=-2.38+PI*((u-.28)/.44);p.push([438+126*cos(z)*h/126,264+126*sin(z)*h/126])}
   }
   if(kind===2){let z=-PI*.87+u*PI*3.24,R=r*(1-u*.94);p.push([480+R*cos(z),286+.86*R*sin(z)])}
  }return p
 }
 const route=points(L,L===2?213:195);
 function curve(kind,col){
  if(kind===2){line(points(kind,213),col,31);line(points(kind,213),pink,7)}
  else for(let r=60;r<=300;r+=27)line(points(kind,r),col,kind===1?9:14);
 }
 function trace(x,y){
  if(select||done)return;
  let next=progress,d=50;
  for(let i=progress;i<=min(160,progress+23);i++){let a=hypot(route[i][0]-x,route[i][1]-y);if(a<d){d=a;next=i}}
  if(d<50){if(next-progress>0&&Math.floor(next/26)>Math.floor(progress/26))pop(470);
   progress=next;
   if(progress>=157){progress=160;drag=false;if(L===2){select=true;pop()}else{done=true;win()}}
  }
 }
 const choices=[2,0,1];
 function match(x,y){
  if(y<170||y>470)return;
  const idx=clamp(Math.floor(x/320),0,2);
  if(choices[idx]===passed.size){
   passed.add(idx);pop();
   if(passed.size===3){done=true;win()}
  }else{wrong=idx;pulse=.45;pop(160)}
 }
 return {
  help:['按住黄色放大镜，沿亮线翻过红色山峰，走到另一边的白点。','跟随黄色放大镜沿紫色小路绕回来，走到另一端。离开后从黄圈继续。','沿旋涡走到中心，再看上面的小样，在旋转后的三张图中找出相同纹路。'][L],
  draw(t,dt){
   rr(0,0,960,540,0,pink);const col=colors[L];
   if(select){
    pulse-=dt;
    if(!done)save(480,116,0,()=>{c.scale(.29,.29);c.translate(-480,-274);curve(passed.size,colors[passed.size])});
    for(let i=0;i<3;i++){
     const x=160+i*320,y=318;
     oval(x,y,143,143,pink,passed.has(i)?teal:pulse>0&&wrong===i?'#ed0656':'#b74c7d',3);
     save(x,y,[-.58,.89,-1.18][i],()=>{c.scale(.405,.405);c.translate(-480,-274);curve(choices[i],passed.has(i)?colors[choices[i]]:ink2)});
     if(passed.has(i))check(x,y+128)
    }
    return;
   }
   for(let j=0;j<3;j++){
    const k=[1,2,0][j];
    if(k===L)ring(838,147+j*135,60,ink2,2);save(838,147+j*135,peek===j?-.28:0,()=>{
      c.scale(.196,.196);c.translate(-480,-274);curve(k,colors[k])
    })
   }
   curve(L,col);
   line(route,'#fffcec',16);line(route,ink2,9);
   for(let i=0;i<161;i+=8)oval(...route[i],3.6,3.6,cream);
   if(progress)line(route.slice(0,progress+1),lemon,10);
   const [x,y]=route[progress],[u,v]=route[min(160,progress+9)];
   oval(...route[160],16,16,'#fff',ink2,5);
   if(!done)arrow(u,v,atan2(v-y,u-x),.7,lemon);
   save(x,y,0,()=>{
    line([[20,20],[50,50]],ink2,15);oval(0,0,33,33,'#fffaff3d',ink2,11);ring(0,0,33,lemon,8);ring(0,0,24,'white',4,3.7,4.59);oval(0,0,8,8,lemon,ink2,2)
   });
   if(!drag&&!done)outline(x,y,45+3*sin(t*4),t,ink2)
  },
  down(x,y){if(done)return;if(select){match(x,y);return}if(x>784){peek=clamp(round((y-147)/135),0,2);pop(450);return}drag=true;trace(x,y)},
  move(x,y){if(drag)trace(x,y)},up(){drag=false;peek=-1},cancel(){drag=false;peek=-1}
 }
};



})();

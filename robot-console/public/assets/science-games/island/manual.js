// 游戏不常驻文字说明。首次操作前用动态指引，点问号才呈现具体关卡目标。
const missions=[
  [
   ['让种子落在星星旗下','点风扇换风力，点小伞兵放飞。也能向右划过小伞兵，划得越长，风越大。'],
   ['这次旗子更近了','上下拖风扇，往下拖可减小风。点小伞兵放飞，看看它在哪里停下。'],
   ['把种子送到远处','点草地放一枚猜想标记，再试着加大风力，把种子送到远处的旗子旁。']
  ],
  [
   ['让白色纸花变蓝','把杯子往上拖，让纸条碰到蓝水。再往下拉，观察水痕的变化。'],
   ['试试两种花茎','分别抬起两只杯子，让两条花茎都碰到水，等一等，再看看颜色。'],
   ['让纸条够到水面','捏住纸条往下拉长，让末端碰到水。往回拖可以缩短。']
  ],
  [
   ['找出藏在叶子里的绿虫','左右滑动叶片，换个颜色，再点小绿虫。按住不动可以放大。'],
   ['哪片叶子上有小绿虫？','先左右滑一下，观察新背景下的三位小客人。长按细看，再点小绿虫。'],
   ['帮褐色小虫躲起来','左右滑换叶片，选一片和虫子颜色相近的叶子，再点小虫藏好。']
  ],
  [
   ['让小车停在车库里','横着拖动绿色毛毡，点小车放行。也能向右划过小车出发。'],
   ['斜坡变高了','横拖毛毡改变长度，再点车库放车。冲过头就多铺一点。'],
   ['只调整出发高度','上下拖动斜坡左端，再点车库放车。看看新旧两次停车线相差多远。']
  ],
  [
   ['让右边的冰化得慢','点右边的冰盒，给它套上外套。点一下太阳时钟，或向右拖动它看变化。'],
   ['把外套换到左边','从右盒往左盒拖，再点太阳时钟，看看哪块冰剩得更多。'],
   ['让右边剩下更多冰','点一个冰盒给它加厚外套，再拖动太阳时钟，比较两边的冰。']
  ],
  [
   ['送水到桶里','先点缺口，补上竹槽。再点左边的水塔开水闸。'],
   ['让水一路往下流','上下拖动中间的支架，再点水塔放水。看看水在哪一段停住。'],
   ['把两只桶都浇满','点一只桶或从岔口朝桶拖，接着点水塔送水。别忘了另一只桶。']
  ],
  [
   ['听听长尺和短尺','点尺尖，或向下拉尺尖再松手。左右拖动尺子换长度，长短各拨一次。'],
   ['找到一样的声音','点小鸟听样音，左右拖尺子，再拨一下。静音时也能比较两条波纹。'],
   ['从三种长度里配对','点小鸟后慢慢拉动尺子。试着找出跟小鸟一样高的声音。']
  ],
  [
   ['让两只小熊坐平','拖动右边的小熊换座位，点正中间的支点试一试。'],
   ['重熊和轻熊坐平','左边的大熊有两只小熊那么重。挪动大熊，点支点看看结果。'],
   ['找更远的平衡坐法','这次两只熊都可以移动。让它们都比上一关坐得远些，再点支点。']
  ],
  [
   ['用纸桥托住一辆车','点车或把它拖到桥面，看看桥会弯多少。'],
   ['让两辆车一起停稳','在桥的两端向上拖动，把纸边折起来。再逐辆放车，桥底不能碰水。'],
   ['试试三辆车','把桥边折得更高，再依次加车。桥底碰水时，换个折法就能收车再试。']
  ],
  [
   ['让花粉去另一朵花','依次点两朵花，也能从一朵花拖到另一朵，蜜蜂会跟着路线飞。'],
   ['把花粉送到另一朵苹果花','从白色苹果花拖到另一朵白花。蜜蜂会先采花粉，再送过去。'],
   ['让两种花都收到花粉','把同种的两朵花依次连起来，再连另一对。飞错了也可以换一朵。']
  ]
];
const instruction=$('manual');
function dismissHelp(){
 if(!instruction.open)return;
 instruction.close();
 prev=performance.now();if(gaming){cancelAnimationFrame(frameId);frameId=requestAnimationFrame(loop)}
 if(hasSound&&ac?.state==='suspended')ac.resume().catch(()=>{});
}
function helpOn(){
 if(!gaming||instruction.open)return;
 cancelGesture();
 const [title,desc]=missions[activeId-1][level];
 $('taskTitle').textContent=state==='won'?'完成啦！':title;
 $('taskText').textContent=state==='won'?help:desc;
 $('taskStatus').textContent=state!=='won'&&help!==opening?help:'';
 $('taskNo').textContent=pages[activeId-1][0]+'　·　第 '+(level+1)+' 关';
 instruction.showModal();
 if(ac?.state==='running')ac.suspend().catch(()=>{})
}
instruction.addEventListener('cancel',e=>{e.preventDefault();dismissHelp()});
instruction.onclick=e=>{if(e.target===instruction||e.target.closest('button'))dismissHelp()};
let opening='',predict=null,fanBurst=-2,trailHint=null;
function windScene(){
 let touch=null;
 function down(x,y){
   if(state==='fly'||state==='won')return;
   const lift=isNarrow?Math.max(73,Math.min(233,(H-810)*.4)):0;
   const fan=isNarrow?[88,189,64]:[53,210,47];
   const isSeed=state==='miss'?Math.hypot(x-seedX,y-(isNarrow?213:225))<56:Math.hypot(x-141,y-132+lift+(isNarrow?12:0))<(isNarrow?73:51);
   if(isSeed)touch={x,y,kind:'seed',p:power};
   else if(Math.hypot(x-fan[0],y-fan[1])<fan[2])touch={x,y,kind:'fan',p:power};
   else if(x>350&&x<620&&y>112&&y<=283){
     predict=clamp(x,368,599);effect('toggle');
     touch={kind:'guess',x,y}
   }
 }
 function move(x,y){
   if(!touch)return;
   const {kind,p}=touch,dx=x-touch.x,dy=y-touch.y;
   if(kind==='guess'){predict=clamp(x,368,599);return}
   if(Math.hypot(dx,dy)>10)touch.moved=true;
   if(!touch.moved)return;
   if(kind==='seed'&&dx<12){trailHint=null;return}
   const amt=Math.abs(dx)>Math.abs(dy)?dx:-dy;
   const n=kind==='fan'?clamp(p+ir(amt/(isNarrow?53:31)),1,3):dx<83?1:dx<164?2:3;
   if(n!==power){choose(n);fanBurst=time}
   if(kind==='seed')trailHint={x:clamp(x,155,560),y:clamp(y,-230,255)}
 }
 return {down,move,
   up(x,y){
     if(!touch)return;const data=touch;
     move(x,y);touch=null;trailHint=null;
     if(data.kind==='seed'){
       if(data.moved&&x-data.x<12)return;
       if(state==='miss')choose(power);
       fire()
     }else if(data.kind==='fan'){
       if(!data.moved)choose(power%3+1);
       else if(state==='miss')choose(power);
       fanBurst=time
     }
   },cancel(){touch=null;trailHint=null}
 }
}
function windOverlay(vertical,origin){
 if(!gaming)return;
 if(predict!==null){
   disc(predict,258,13,4,'#77283c');disc(predict,257,11,3,'#f45e67');disc(predict,256,6,2,'#fff3c7');
   box(predict-1,247,2,10,'#a33539');star(predict,244,1,true)
 }
 if(trailHint){
   let {x,y}=trailHint;
   c.save();c.setLineDash([4,5]);path([[141,origin],[x,y]],'#fffadc',2.5);c.restore();
   glint(x,y,5)
 }
}
let heldAt=0,contactPoint=null;
function ripple(x,y){
 heldAt=time;contactPoint=[x,y]
}
function cursorNote(){
 if(!contactPoint||lowMotion||state==='won')return;
 const d=time-heldAt;
 if(d>.42){contactPoint=null;return}
 c.save();c.globalAlpha=1-d/.42;c.strokeStyle='#fff9cf';c.lineWidth=2;
 c.beginPath();c.arc(contactPoint[0],contactPoint[1],12+d*38,0,pi*2);c.stroke();c.restore()
}

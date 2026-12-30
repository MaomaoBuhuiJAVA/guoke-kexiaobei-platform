// 雪地、分豆铺、地下厨房。统一使用场景内的物体作为操作入口。
(()=>{
 const {min,max,abs,PI,sin,cos,pow,sqrt,exp,hypot,atan2}=Math,TAU=2*PI;
 const between=(v,a,b)=>v>=a&&v<=b;
 const inside=(x,y,u,v,rx,ry)=>((x-u)/rx)**2+((y-v)/ry)**2<=1;
 const orbit=(x,y,a,fn)=>{c.save();c.translate(x,y);c.rotate(a);fn();c.restore()};
 const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 function shine(x,y,r,t){
   let s=(sin(t*4.5)+1)*.5;
   if(s<.08)return;
   c.save();c.translate(x,y);c.scale(s*r,s*r);c.beginPath();
   c.moveTo(0,-1);for(let i=0;i<4;i++){c.quadraticCurveTo(0,0,1,0);c.rotate(PI/2)}
   c.fillStyle='#fff8bf';c.fill();c.restore();
 }
 function stroke(path,paint,width){
   c.strokeStyle=paint;c.lineCap=c.lineJoin='round';c.lineWidth=width;c.stroke(path)
 }
 function fill(path,paint){c.fillStyle=paint;c.fill(path)}
 function ball(x,y,r,lit,mid,dark){
   let g=c.createRadialGradient(x-r*.32,y-r*.42,r*.07,x,y,r);
   g.addColorStop(0,lit);g.addColorStop(.56,mid);g.addColorStop(1,dark);return g;
 }
 function arrow(x,y,angle,t){
   orbit(x,y,angle,()=>{
     const d=cos(4*t)*4;
     const p=new Path2D('M-12 -7 L0 3 12 -7');
     c.translate(0,d);stroke(p,'#96572b',11);stroke(p,'#fff8e0',8);stroke(p,'#ffbf38',4);
   });
 }
 // 11  足迹的阴影由形状内部生成，能看清趾垫、蹼和朝向。
 const web=new Path2D('M-4 17 Q-8 8-23-8 Q-26-14-19-11 Q-10-8-6-12 L-2-22 Q0-26 2-22 L6-12 Q10-8 19-11 Q26-14 23-8 Q8 8 4 17 Q0 23-4 17Z');
 const pad=new Path2D('M-18 11C-16 5-9 2-7-3C-4-8 4-8 7-3C9 1 15 5 17 10C20 20 13 21 7 19Q0 16-7 19C-17 23-20 19-18 11Z');
 for(let [x,y,a] of [[-18,-6,-.53],[-7,-16,-.18],[7,-16,.18],[18,-6,.53]]){
    pad.moveTo(x+4.7*cos(a),y+4.7*sin(a));pad.ellipse(x,y,4.7,7.5,a,0,TAU);
 }
 function paw(k,x,y,rot,s,bright=false){
   const p=k?pad:web;
   orbit(x,y,rot,()=>{
     c.scale(s,s*.84);c.save();c.translate(0,2.2);stroke(p,'#ffffffde',3.5);c.restore();
     fill(p,bright?(k?grad(-11,-19,12,20,'#174a71','#3f97bc','#88d0dd'):grad(-11,-19,12,20,'#c7621a','#eda21e','#ffe787')):grad(-9,-19,8,19,'#52648e','#8396ba','#c0cce0'));
     c.save();c.clip(p);c.translate(-1.5,-2);stroke(p,bright?'#68331947':'#425d834d',5.5);c.restore();
     stroke(p,bright?'#79553e47':'#50689342',1.4);
     if(!k)for(const m of [-1,0,1])line(0,13,m*17,m?-7:-17,bright?'#a84c193d':'#3448733d',1.75)
   })
 }
 games[11]=function(L){
   const roles=['duck','cat'];
   const paths=L===2?[
     [[693,480],[613,441],[512,383],[423,352],[331,325],[224,301]],
     [[290,475],[378,448],[467,410],[556,364],[646,334],[730,302]]
   ]:[
     [[409,470],[348,432],[315,375],[253,345],[190,326]],
     [[547,468],[607,425],[646,372],[710,346],[767,323]]
   ];
   const target=L===2?1:0,trail=paths[target];
   const animals=roles.map((key,k)=>({key,k,x:k?760:200,feet:L===2?264:L?283:343,bounce:-10,next:0,taps:0}));
   let hold=null,now=0,scratch=[],prints=[],puffs=[],through=0,wrong=null,complete=null;
   const guide=L===0?'点小鸭和小猫':L===1?'跟着鸭脚印':'跟着猫爪印';
   tip(guide);
   function snow(x,y,count=12){
     for(let i=0;i<count;i++)puffs.push({x,y,vx:Math.random()*136-68,vy:-Math.random()*106-18,life:.29+Math.random()*.29,r:1+5*Math.random()});
   }
   function pat(a){
     a.bounce=now;a.taps++;
     if(!L){
       a.next=now+.20;
       if(a.taps===1&&animals[1-a.k].taps===0)tip(a.k?'再点小鸭':'再点小猫')
     }
     sound(a.k?'pop':'chirp');snow(a.x,a.feet,14)
   }
   function step(x,y){
     if(!L||through>=trail.length)return;
     const [u,v]=trail[through];
     if(dist(x,y,u,v)<=39){
        through++;sound(through%2?'soft':'drop');snow(u,v,10);wrong=null;
        if(through===trail.length){
          pat(animals[target]);burst(u,v,'#ffd851',15);complete=now+.5
        }else tip(guide);
     }else{
       const m=paths[1-target].find(([a,b])=>dist(x,y,a,b)<28);
       if(m&&(!wrong||now-wrong.t>1)){
         wrong={p:m,t:now};sound('tap');tip(target?'找有肉垫的':'找带蹼的')
       }
     }
   }
   function animalAt(x,y){
     return animals.find(a=>inside(x,y,a.x,a.feet-(L?82:112),L?104:130,L?93:130))
   }
   function rub(x,y){
     if(y<202)return;
     scratch.push({x,y,t:now});
     if(scratch.length>180)scratch.shift();
   }
   function drag(x,y){
      if(!hold)return;
      const a=hold.who;
      if(a&&!L){
        if(!hold.drag&&dist(x,y,hold.x,hold.y)>8){hold.drag=true;a.next=0}
        if(hold.drag){
          a.x=clamp(x+hold.dx,a.k?594:145,a.k?825:366);
          a.feet=clamp(y+hold.dy,332,456);
          if(dist(a.x,a.feet,hold.lx,hold.ly)>49||!hold.stamp){
            let angle=atan2(a.x-hold.lx,hold.ly-a.feet);
            prints.push([a.k,hold.lx,hold.ly,angle,now]);hold.stamp=true;
            snow(hold.lx,hold.ly,6);sound('soft');
            hold.lx=a.x;hold.ly=a.feet;
          }
        }
        return
      }
      const n=max(1,Math.ceil(dist(x,y,hold.x,hold.y)/10));
      for(let i=1;i<=n;i++){
         const xx=hold.x+(x-hold.x)*i/n,yy=hold.y+(y-hold.y)*i/n;
         if(L)step(xx,yy);else rub(xx,yy)
      }
      hold.x=x;hold.y=y;
   }
   return {
    focus:(x,y)=>!!animalAt(x,y)||y>210,
    down(x,y){
      let a=animalAt(x,y);hold={x,y,who:a};
      if(a){Object.assign(hold,{dx:a.x-x,dy:a.feet-y,lx:a.x,ly:a.feet});pat(a)}
      else if(!L&&y>202){rub(x,y);snow(x,y);sound('soft')}
      if(L)step(x,y)
    },
    move:drag,up(x,y){drag(x,y);hold=null},cancel(){hold=null},
    draw(t,dt){
      now=t;
      for(const a of animals)if(a.next&&a.next<=t&&hold?.who!==a){
        a.next=0;
        const u=a.x+(a.k?-1:1)*((a.taps-1)%3-1)*43;
        prints.push([a.k,u-25,a.feet+36,-.11,t],[a.k,u+25,a.feet+69,.09,t]);snow(u,a.feet+43,14);sound('soft')
      }
      if(!L&&complete===null&&animals.every(a=>a.taps>0&&!a.next))complete=t+.88;
      scratch=scratch.filter(s=>t-s.t<2);
      for(let p of scratch){c.save();c.globalAlpha=(1-(t-p.t)/2)*.42;oval(p.x,p.y,13,9,'#9caed1');c.restore()}
      if(L){
       for(const k of [0,1]){
         const path=paths[k];
         c.save();c.setLineDash([3,12]);
         const q=new Path2D();path.forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y));
         stroke(q,'#7a89b167',3);c.restore();
         if(k===target&&through>1){
           const p=new Path2D();path.slice(0,through).forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));
           stroke(p,'#fffbf2',7);stroke(p,k?'#5caaba':'#eeb454',3)
         }
         path.forEach(([x,y],i)=>{
           const active=k===target&&i===through;
           if(active){oval(x,y,33,31,'#fff8d84d','#fcfffb',3);oval(x,y,30,28,'#ffffff20','#e8a430',2)}
           const a=path[i+1]||[animals[k].x,animals[k].feet];
           paw(k,x,y,atan2(a[0]-x,y-a[1]),active?1.12+.06*sin(t*5):.96,k===target&&i<through)
         })
       }
       if(wrong&&t-wrong.t<1.35){
          const [x,y]=wrong.p;
          line(x,y-13,x,y-46,'#8c643b',7);
          oval(x,y-77,43,40,'#fffdf3','#b98943',5);paw(1-target,x,y-77,0,1.29)
       }
      }else{
        if(prints.length>36)prints=prints.slice(-36);
        for(let [k,x,y,a,start] of prints)paw(k,x,y,a,1.15+max(0,.42-(t-start)),false)
      }
      for(let a of animals){
        let u=t-a.bounce,hop=u<.48?sin(u*PI/.48):0;
        const h=L?(a.k?179:159):(a.k?226:194),w=L?(a.k?175:148):(a.k?222:180);
        shadow(a.x,a.feet-1,w*.45,17,.23);
        let jump=hop*32+Number(hold?.who===a&&hold.drag)*12;
        art(a.key,a.x,a.feet-h*.5-jump,w,h,sin(t*2.5+a.k)*.014+hop*(a.k?-.09:.09),!!a.k);
        if(u<.46)shine(a.x+(a.k?-1:1)*85,a.feet-h+10-u*65,18,1.6*u)
      }
      puffs=puffs.filter(p=>p.life>0);
      for(const p of puffs){
         p.x+=p.vx*dt;p.vy+=240*dt;p.y+=p.vy*dt;p.life-=dt;
         oval(p.x,p.y,p.r,p.r,'rgba(255,255,255,'+clamp(p.life*4,0,1)+')')
      }
      for(let i=0;i<42;i++){
        let u=t*(8+i%4*4),x=(i*151+12*sin(t+i))%970,y=(74*i+u)%556;
        oval(x,y,1.2+i%3*.71,1.2+i%3*.71,'#ffffffbe')
      }
      if(complete!==null&&t>complete&&!won)win(L?'找到了！':'脚印不一样！');
      if(!won&&L&&through<trail.length){
        const [x,y]=trail[through];ring(x,y,33)
      }
      if(!won&&!L){let a=animals.find(a=>!a.taps);if(a)ring(a.x,a.feet-95,41)}
    }
   }
 };

 // 13  筛上的物体沿各自的孔列滚动，以中心穿过孔口的时刻判定下落。
 function bead(x,y,r,amber='#ffa20c'){
    oval(x,y,r*.98,r,ball(x,y,r,'#ffe683',amber,'#af4c0b'),'#984712',1);
    oval(x-r*.36,y-r*.43,r*.29,r*.18,'#fff9d4bd');
    let p=new Path2D();p.moveTo(x+r*.47,y-r*.34);p.quadraticCurveTo(x+r*.7,y,x+r*.41,y+r*.45);stroke(p,'#da67197a',r*.1);
 }
 function pit(x,y,r){
    oval(x,y+1.7,r+.9,r*.51+1.4,'#ffdc91');
    oval(x,y,r,r*.55,grad(x,y-r*.7,x,y+r*.55,'#6b3011','#aa5b24','#472410','#1b140b'));
    c.beginPath();c.ellipse(x,y,r*.94,r*.48,0,3.65,5.9);
    c.lineWidth=1.7;c.strokeStyle='#6b3511';c.stroke()
 }
 function selector(x,y,r,on){
    shadow(x,y+29,41,11,.35);
    oval(x,y+4,38,38,'#884515');
    oval(x,y,38,38,grad(x-35,y-36,x+28,y+36,'#ffefbf','#cd7e39','#ae5812'),on?'#fff790':'#704427',on?5:2);
    oval(x,y,32,32,grad(x-35,y+3,x+23,y-28,'#efaf67','#f7c374','#e89d4f'),'#904609',2);
    for(let j=-2;j<=2;j++)line(x-23,y+j*9,x+23,y+j*9,'#af642438',1.5);
    const a=r*.74;
    oval(x,y+1.8,a+1,a+1,'#fff2b8');
    oval(x,y,a,a,grad(x,y-a,x,y+a,'#8e4b1d','#3f2411','#1e190d'));
    if(on){
       oval(x+27,y+24,13,13,'#387650','#fffcd8',2.2);
       line(x+21,y+24,x+26,y+29,'#fffbdb',3.5);line(x+26,y+29,x+34,y+18,'#fffbdb',3.5);
    }
 }
 games[13]=function(L){
    const sizes=[[18],[6,18],[11,21,38]][L],bean=L===2?15:10;
    const choices=[[],[129,227],[64,162,260]][L],rnut=30;
    const center=618;
    let choice=0,now=0,tilt=0,speed=0,shake=0,bad=false,slide=null,stateChange=-1,finish=-1,bob=-1,notice=-5,quiet=-5;
    const holes=[];
    for(let j=-1;j<=1;j++)for(let i=-2;i<=2;i++)holes.push([i*82,42*j]);
    const objective=L===0?'左右摇一摇':L===1?'小孔能漏下吗':'选筛子再摇';
    tip(objective);
    function portion(){
       return [[sizes[choice]>rnut?-84:-126,-1,1],[40,0,1],[121,-1,1],[-136,1],[-55,-1],[58,1],[167,0],[134,1],[-41,0]].map(([x,row,nut],i)=>({
          x,y:row*42,u:0,d:0,a:0,r:nut?rnut:bean,nut:!!nut,mode:0,i,dx:0,dy:0
       }));
    }
    let all=portion();
    function change(i){
       if(i===choice&&!bad&&!won){nudge();return}
       choice=i;all=portion();bad=false;finish=-1;notice=-5;quiet=-5;shake=0;speed=0;tilt=0;stateChange=now;
       sound('click');tip('摇一摇试试');
    }
    function nudge(){
       if(bad){tip('换个筛子试试');return}
       if(finish>=0){shake=.42;return}
       shake=.86;speed=tilt>=0?-220:220;
       if(now-quiet>.25)sound('spin');quiet=now;
       if(sizes[choice]<bean){notice=now;tip('豆子卡住啦')}
       else tip('让豆子滚起来');
    }
    function step(t,dt){
       const r=sizes[choice];
       const impulse=shake>0?sin((.86-shake)*18)*32*min(1,shake*3.9):0;
       const aim=slide?.drag ? clamp(slide.x-slide.ox,-40,40):impulse;
       const acc=(aim-tilt)*440-speed*23;
       speed+=acc*dt;tilt=clamp(tilt+speed*dt,-43,43);
       shake=max(0,shake-dt);
       for(const b of all){
         if(!b.mode){
            const x0=b.x;
            b.u=clamp((b.u-acc*dt*(b.nut?.26:.87))*exp(-dt*2.8),-570,570);
            b.x+=b.u*dt;
            const lim=(b.y===0?231:201)-b.r;
            if(abs(b.x)>lim){b.x=clamp(b.x,-lim,lim);b.u*=-.64}
            b.a+=(b.x-x0)/b.r;
            if(!b.nut||r>rnut){
              const match=holes.find(([x,y])=>b.y===y&&r>b.r&&x+r-b.r>=min(x0,b.x)&&x-r+b.r<=max(x0,b.x));
              if(match&&abs(b.u)>2&&!bad){
                b.mode=1;b.x=match[0];b.d=0;
                b.dx=b.x+tilt;b.dy=b.y+214;
              }
            }
         }else if(b.mode===1){
            b.d+=dt;
            if(b.d>.19){
               b.mode=2;b.d=0;
               const order=b.i-3;b.dy=324;b.u=b.dx*.38;
               b.target=b.nut?b.dx*.77:(order-2.5)*46;
               b.ground=b.nut?400:412+(order%2)*7
            }
         }else if(b.mode===2){
            b.d+=dt;
            let f=min(1,b.d/.4);
            b.dy=324+(b.ground-324)*f*f;
            b.u=b.dx+(b.target-b.dx)*f;
            if(f>=1){
               b.mode=3;b.d=0;sound('drop');
               if(b.nut){bad=true;notice=t;tip('栗子也漏了！');burst(center+b.u,b.ground,'#ffe1a3',7)}
            }
         }else b.d+=dt
       }
       // Contact between bodies within the same row, with restitution.
       for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){
          const a=all[i],b=all[j];
          if(a.mode||b.mode||a.y!==b.y)continue;
          const d=b.x-a.x,over=a.r+b.r-abs(d);
          if(over<=0)continue;
          const sign=d>0?1:-1,h=sign*over;
          const frac=b.r*b.r/(a.r*a.r+b.r*b.r);
          a.x-=frac*h;b.x+=(1-frac)*h;
          const rel=a.u-b.u;
          if(sign*rel>0){a.u-=rel*frac*1.42;b.u+=rel*(1-frac)*1.42}
       }
       if(!bad&&r<=rnut&&all.every(b=>b.nut?!b.mode:b.mode===3)){
          if(finish<0){finish=t;bob=t;burst(center,408,'#ffe899',16)}
          if(!won&&t-finish>.58)win('豆子分好啦！')
       }
    }
    function drawBody(b,x,y,scale=1){
       let r=b.r*scale;
       if(b.nut)art('chestnut',x,y,r*2,r*1.83,b.a);
       else bead(x,y,r)
    }
    function drum(t){
       const pos=center+tilt;
       shadow(center,453,265,25,.35);
       for(let x of [center-209,center+209]){
          rr(x-17,247,34,187,12,grad(x-17,0,x+17,0,'#843c12','#da8e46','#a05a22','#5b2c0c'),'#70461c',1.5);
          for(let j of [364,419])rr(x-20,j,40,10,4,grad(x-17,0,x+17,0,'#874510','#f7b572','#7e3d09'),'#703d19',1)
       }
       const glaze=grad(445,391,821,456,'#b66e3c','#fff1d6','#f3d8b7','#ba754b');
       rr(430,378,375,83,34,glaze,'#8d512d',2.4);
       rr(430,371,375,71,29,'#fff4d6','#cb9266',2.5);
       rr(443,381,349,53,24,grad(0,380,0,442,'#9c5120','#dca266','#f2c990','#fff8dd'),'#be8859',2);
       for(let b of all)if(b.mode>=2){
          let x=center+b.u,y=b.dy;
          if(b.mode===3)y-=abs(sin(b.d*18))*13*exp(-5*b.d);
          shadow(x,b.ground+b.r*.66,b.r*1.3,5,.27);drawBody(b,x,y)
       }
       let dy=(1-ease((t-stateChange)/.34))*-13;
       orbit(pos,219+dy,tilt*.0007,()=>{
          art('sieve',0,0,538,270);
          c.save();c.beginPath();c.ellipse(0,-7,241,77,0,0,TAU);c.clip();
          oval(0,-5,244,81,grad(0,-88,0,76,'#874317','#dda360','#f7c87b','#edaa59','#ffd695'));
          for(let i=0;i<64;i++){
             let j=i*2.5-84;
             c.beginPath();c.moveTo(-250,j);c.bezierCurveTo(-89,j+sin(i*.12)*7,45,j-8,241,j+sin(i*.28)*3);
             c.strokeStyle=i%3===0?'#ffdd9b6a':'#ac54241e';c.lineWidth=1.1;c.stroke()
          }
          for(let [x,y] of holes)pit(x,y-5,sizes[choice]);
          c.restore();
          for(let b of all)if(!b.mode)shadow(b.x+3,b.y-5,b.r*1.33,b.r*.48,.35);
          for(let b of all.slice().sort((u,v)=>u.y-v.y)){
            if(!b.mode)drawBody(b,b.x,b.y-5-b.r*.62);
            else if(b.mode===1)drawBody(b,b.x,b.y-5+b.d*24,1-ease(b.d/.20)*.97)
          }
       });
       if(!slide&&shake<=0&&!won&&!bad&&t-notice>1.55){
          for(const dir of [-1,1])arrow(pos+(262+sin(t*3)*4)*dir,292,dir<0?PI*.5:-PI*.5,t)
       }
    }
    function hitChoice(x,y){return choices.findIndex(u=>dist(x,y,u,443)<48)}
    function isDrum(x,y){return inside(x,y,center+tilt,223,287,157)}
    function isSquirrel(x,y){return inside(x,y,188,239,148,154)}
    return {
      focus:(x,y)=>hitChoice(x,y)>=0||isDrum(x,y)||isSquirrel(x,y)||inside(x,y,620,413,200,52),
      down(x,y){
         const i=hitChoice(x,y);
         if(i>=0){change(i);return}
         if(isSquirrel(x,y)){bob=now;burst(242,146,'#ffec87',9);sound('chirp');nudge();return}
         if(isDrum(x,y)){slide={x,ox:x-tilt,x0:x,drag:false};nudge();return}
         if(inside(x,y,620,413,200,52)){
            if(won&&all.some(b=>b.mode===3)){
               change(choice);return
            }
            for(let b of all)if(b.mode===3)b.d=0;
            burst(x,y,'#fff3ba',7);sound('tap');if(!won)tip('豆子落进盘子')
         }
      },
      move(x,y){if(slide){slide.x=x;if(abs(x-slide.x0)>7)slide.drag=true}},
      up(){if(slide?.drag&&!bad&&finish<0)shake=.51;slide=null},
      cancel(){slide=null;speed=0;shake=0},
      draw(t,dt){
         now=t;
         for(let i=0,n=max(1,Math.ceil(dt/.009));i<n;i++)step(t,dt/n);
         const jump=between(t-bob,0,.47)?sin((t-bob)*PI/.47):0;
         shadow(168,396,124,23,.32);
         art('squirrel',172,242-jump*22,297,306,sin(t*2.4)*.008+.04*jump);
         drum(t);
         choices.forEach((x,i)=>selector(x,443,sizes[i],i===choice));
         if(t-notice<2){
            const x=335,y=153;
            line(x-19,y+23,x-51,y+58,'#85461c',16);line(x-19,y+22,x-50,y+57,'#d59b63',10);
            oval(x,y,56,56,'#ffefbc','#6c3917',4);oval(x,y,49,49,'#eab467','#fff9dc',2);
            pit(x,y+15,min(41,sizes[choice]*2.2));
            if(!bad)bead(x,y-9,bean*1.72);else art('chestnut',x,y-11,58,53);
         }
         if(!won&&finish<0){
           if(bad||t-notice<3.5)ring(choices[1]??227,443,36);
           else ring(center-75,247,40,center+72,247)
         }
      }
    }
 };

 // 14  表土只遮挡地下部分。根茎、叶球和果实可分别采摘、配回。
 function roots(x,y,w,len,seed){
    for(let i=0;i<9;i++){
      const a=i===0?0:((i%2?.55:-.55)+(sin(i*21+seed)*.43)),r=len*(1-abs(a)*.46);
      let px=x,py=y;
      for(let j=1;j<=17;j++){
         const u=j/17,nx=x+w*(sin(u*4+seed)*a*.19+a*pow(u,.8)+.07*sin(j*.8+seed*i)),
           ny=y+r*u,sz=(1-u)*((i===0?5.3:2.5)+cos(seed+i))+.51;
         line(px+1,py+1,nx+1,ny+1,'#31160d93',sz+1);
         line(px,py,nx,ny,i<2?'#edcb90':'#c59861',sz);
         if(j%3===0)line(px,py,px+sin(i+j)*13,py+15+sin(px)*9,'#d9b580b8',.85);
         px=nx;py=ny
      }
    }
 }
 function tomato(x,y,r){
   c.save();c.translate(x,y);c.scale(r/32,r/32);
   shadow(2,26,29,9,.24);
   oval(0,0,33,30,ball(0,0,33,'#ff9b56','#e83a1c','#8d170d'),'#a93819',1);
   for(let j=0;j<13;j++)oval(23*sin(j*17),13*cos(j*26)+5,1.6,.9,'#f4673c68');
   for(let i=0;i<6;i++)orbit(0,-22,i*PI/3,()=>{
      let p=new Path2D('M0 0Q-7 -1 0 -21Q6 -6 0 0');fill(p,grad(0,-18,0,1,'#8bbe49','#37601c'))
   });
   oval(-17,-10,5,3,'#ffdeb68a');c.restore();
 }
 function vine(x,y){
   roots(x,y,43,102,3);
   orbit(x,y,0,()=>{
     let p=new Path2D('M0 0 Q-19 -50 7 -86 Q22 -121 8 -155');
     stroke(p,'#334c12',8);stroke(p,'#819e2f',4.5);
     for(let i=0;i<6;i++){
       let xx=sin(i*2.8)*7,yy=-29-23*i;
       orbit(xx,yy,i%2?-1.1:1.05,()=>{
         let leaf=new Path2D('M0 0Q-31 -12 -23 -33L-15 -31Q-21 -54 0 -67Q21 -50 15 -35L21 -39Q29 -6 0 0');
         fill(leaf,grad(-26,-49,17,-15,'#d7ec61','#719524','#2e5519'));stroke(leaf,'#4f7022',1.6);
         line(0,0,0,-59,'#d7dd7a',1.65);
         for(let j=0;j<3;j++)for(let d of [-1,1])line(0,-j*11-7,15*d,-j*11-19,'#c9d976',1)
       })
     }
   });
 }
 function woven(x,y,w,h,front){
   const n=12;
   c.save();c.translate(x,y);c.scale(w/180,h/90);
   if(!front){
      shadow(0,36,94,14,.55);
      let arc=new Path2D('M-75 -6 C-69 -117 65 -117 75 -6');
      stroke(arc,'#753c20',13);stroke(arc,'#cc8540',10);stroke(arc,'#f5c671',2);
      oval(0,-11,90,32,grad(0,-44,0,1,'#e7ac5a','#633311','#8f5223'),'#d2914b',6);
   }else{
      let p=new Path2D('M-91 -14Q0 21 91 -14L77 35Q0 52 -77 35Z');
      fill(p,grad(-88,11,77,15,'#8c481d','#e0a357','#ffd488','#b5662b','#794021'));stroke(p,'#6b310d',2);
      c.save();c.clip(p);
      for(let j=0;j<5;j++)for(let i=0;i<n+1;i++){
         const xx=-96+(i+j%2*.5)*16,yy=j*10-xx*xx*.00195;
         rr(xx,yy,16,9,3,grad(0,yy,0,yy+10,'#fff19d7a','#cd7b201f','#67300778'),'#773d195a',.85)
      }
      c.restore();
      let edge=new Path2D('M-89 -12Q0 22 89 -12');stroke(edge,'#864717',9);stroke(edge,'#f2b95c',6);
   }
   c.restore()
 }
 games[14]=function(L){
    const soil=274,vx=L===2?[380,615,815]:[450,740],tray=[210,475,749];
    const spots=[[380,335],[615,208],[815,188]];
    const y0=soil+19;
    let openness=L?1:0,openGoal=openness,current=0,action=null,bunny=-3,worm=-1,hover=-1,after=-1,sel=-1,guide=-1;
    let cards=vx.map((x,i)=>({i,x,picked:false,start:-4,nod:-2,home:tray[i],seed:i+2}));
    const words=['往下拉，看根','拔萝卜，摘菜','送回生长处'];
    tip(words[L]);
    function paint(i,x,y,s=1,a=0){
      if(i===2)tomato(x,y,42*s);
      else if(i===0)art('carrot',x,y,182*s,311*s,a);
      else art('cabbage',x,y,191*s,158*s,a)
    }
    function crawl(t){
      const dx=(L===1?477:105)+sin(t*.71)*27,dy=(L===1?414:366)+cos(t*.8)*13;
      if(openness<.35)return;
      let bounce=32*sin(PI*clamp((t-worm)/.68,0,1));
      for(let j=0;j<25;j++){
        const x=dx+j*4,y=dy+12*sin(j*.29+t*2.9)-bounce*j/24;
        oval(x,y+3,6,6,'#5d251daa');
        oval(x,y,5.7,6,grad(x,y-5,x,y+6,'#efab7b','#c37058','#8a382c'));
        if(j===24)oval(x+1.5,y-2,1.6,1.6,'#381a0a')
      }
    }
    function planted(b,t){
       const i=b.i,x=b.x,duration=t-b.start,scale=(!b.picked||L===1)?1:.72+.28*ease(duration/.27);
       const angle=sin(t*1.75+x)*.008+sin((t-b.nod)*21)*.12*max(0,1-(t-b.nod)*2);
       if(i===1)roots(x,soil-7,65,145,12);
       if(i===2)vine(859,soil);
       let airborne=L===1&&action?.obj===b&&action.drag;
       if(L===2&&!b.picked){
         let [u,v]=spots[i];
         if(i===0){
            c.save();c.beginPath();c.rect(x-120,76,240,soil-82);c.clip();paint(0,x,y0);c.restore();
            let hole=new Path2D('M337 274Q365 395 382 405Q398 391 423 274 Q381 279 337 274Z');
            fill(hole,'#341806b5');c.save();c.setLineDash([6,6]);stroke(hole,'#fff0bd',2.6);c.restore()
         }else{
            let q=new Path2D();q.ellipse(u,v,i===1?85:43,i===1?66:42,0,0,TAU);
            fill(q,'#fffbe063');c.save();c.setLineDash([6,7]);stroke(q,'#fffce3',3.8);c.restore()
         }
         return
       }
       if(L===1&&(b.picked||airborne)){
         oval(x,soil+2,i===0?39:45,9,'#281105d5','#b7824d',2);return
       }
       if(i===0){
         roots(x,soil+31,55,139,4);
         shadow(x,soil+4,51,9,.29);paint(i,x,y0,scale,angle)
       }else if(i===1){
         shadow(x,soil,86,16,.4);paint(i,x,soil-67,scale,angle)
       }else paint(i,x,188,scale)
    }
    function collect(b){
       if(b.picked)return;
       b.picked=true;b.start=current;bunny=current;
       b.from=action?.drag?[action.x,action.y]:[b.x,b.i===0?y0:soil-67];
       burst(b.x,soil,'#ffdf86',12);sound('pop');sel=-1;
       const next=cards.find(b=>!b.picked);
       if(!next)after=current+(L===1?.84:.52);
       else tip(L===1?(next.i?'摘下卷心菜':'向上拔萝卜'):'还剩'+cards.filter(b=>!b.picked).length+'个')
    }
    function chooseObject(x,y){
       return cards.find(b=>!b.picked&&(L===1?
         (b.i===0?inside(x,y,b.x,210,92,93):inside(x,y,b.x,soil-70,109,93)):
         inside(x,y,b.home,462,82,60)))
    }
    function locationAt(x,y){
      return spots.findIndex(([u,v],i)=>inside(x,y,u,v,i===0?99:i===1?110:83,i===0?88:92))
    }
    function place(i){
       if(sel<0)return;
       if(i===sel)collect(cards[i]);
       else {
         if(i>=0){cards[i].nod=current;sound('soft');tip(['找地下的根','找地上的叶球','找藤上的果子'][sel])}
       }
    }
    function drag(x,y){
       if(!action)return;
       const a=action;
       if(dist(x,y,a.ox,a.oy)>7)a.drag=true;
       a.x=x;a.y=y;
       if(a.soil&&a.drag){
         openness=clamp(a.original+(y-a.oy)/210,0,1);openGoal=openness
       }
    }
    function bounce(){bunny=current;burst(237,127,'#ffdd7e',7);sound('chirp')}
    return {
      down(x,y){
        if(inside(x,y,158,173,122,102)){bounce();return}
        if(openness>.34&&inside(x,y,L===1?529:157,L===1?414:366,93,53)){
           worm=current;sound('soft');burst(x,y,'#d99165',5);return
        }
        if(!L){
          if(y>=soil-27){action={ox:x,oy:y,x,y,soil:true,original:openness};sound('soft')}
          else for(const b of cards)if(abs(b.x-x)<100){b.nod=current;sound('tap')}
          return
        }
        let b=chooseObject(x,y);
        if(b){action={ox:x,oy:y,x,y,obj:b};sound('tap');if(L===2)sel=b.i;return}
        if(L===2){
           let i=locationAt(x,y);
           if(sel!==-1)place(i);
           else if(i!==-1&&!cards[i].picked){guide=i;tip('先选篮子里的菜');sound('tap')}
        }else if(abs(x-vx[0])<100&&!cards[0].picked){cards[0].nod=current;tip('抓住绿叶往上拔');sound('soft')}
      },
      focus(x,y){return !L||!!chooseObject(x,y)||locationAt(x,y)!==-1||inside(x,y,153,174,122,103)||inside(x,y,L===1?529:157,L===1?414:366,93,53)},
      move:drag,
      up(x,y){
         const a=action;if(!a)return;
         drag(x,y);
         if(a.soil)openGoal=a.drag?(openness>=.65?1:openness):openness>.95?0:1;
         else if(L===1){
           let b=a.obj;
           if(!a.drag||y<a.oy-33||(x<278&&y>383))collect(b);
           else{b.nod=current;tip(b.i===0?'向上拔一拔':'向上摘一摘')}
         }else if(a.drag)place(locationAt(x,y));
         action=null
      },
      cancel(){if(action?.soil)openGoal=action.original;action=null;sel=-1;guide=-1},
      draw(t,dt){
         current=t;
         if(!action?.soil)openness+=(openGoal-openness)*(1-exp(-dt*10));
         const yy=soil+openness*216;
         c.save();
         if(!L){c.beginPath();c.rect(0,0,960,yy);c.clip()}
         for(const b of cards)planted(b,t);
         crawl(t);
         c.restore();
         if(!L){
           if(!won||openness<.94){
             let h=yy+5;
             line(35,h+3,926,h+3,'#3c1f0ecf',9);line(35,h,926,h,'#f1cea3',8);
             c.save();c.setLineDash([4,8]);line(35,h,926,h,'#b18045',4);c.restore();
             rr(433,h-19,104,41,19,grad(0,h-19,0,h+20,'#ffebba','#e2a34a','#a76c31'),'#6e361c',3);
             arrow(485,h,openness>.94?PI:0,t)
           }
           if(openness>=.91&&after<0){
              after=t+.86;burst(vx[0],363,'#ffa833',13);burst(vx[1],333,'#ffdf8e',10);sound('spark')
           }
           if(openness<.91&&after>=0&&!won)after=-1
         }
         let hop=between(t-bunny,0,.58)?sin((t-bunny)*PI/.58):0;
         shadow(153,273,111,14,.31);art('bunny',152,181-hop*20,208,199,.015*sin(t*2.9)+hop*.078);
         if(L===1){
            woven(157,455,208,91,false);
            for(const b of cards)if(b.picked){
               const u=ease((t-b.start)/.66),[x,y]=b.from;
               paint(b.i,x+(121+b.i*77-x)*u,y+(428-y)*u-121*sin(PI*u),1-u*(b.i?.55:.64),(b.i?.26:-.43)*u)
            }
            woven(157,455,208,91,true);
            if(action?.drag&&action.obj){
              const i=action.obj.i;paint(i,action.x,action.y+(i?0:59),.90,-.12)
            }
         }else if(L===2&&!won){
            for(const b of cards)if(!b.picked){
               let x=b.home;
               if(sel===b.i)oval(x,464,88,51,'#ffe7864a','#fff2ab',3.5);
               shadow(x,506,81,9,.5);
               rr(x-76,428,152,73,33,grad(0,427,0,507,'#f2cc84','#a75c2b','#fcda99'),'#77471b',4);
               rr(x-68,433,136,59,30,grad(0,431,0,491,'#693817','#e0a462','#f7d6a5'),'#ffebba',2.5);
               if(sel!==b.i||!action?.drag)paint(b.i,x,457,b.i===0?.388:b.i===1?.52:.86,b.i===0?.96:0)
            }
            if(sel!==-1&&action?.drag)paint(sel,action.x,action.y,sel===0?.58:.83)
         }
         if(after>0&&t>after&&!won)win(['原来藏在土里','装满一篮菜！','都长对啦！'][L]);
         if(!won&&after<0&&!action){
           if(!L)ring(485,soil+openness*216,29,485,490);
           if(L===1){const b=cards.find(b=>!b.picked);if(b)ring(b.x,185,32,b.x,117)}
           if(L===2){
             let i=sel>=0?sel:guide>=0&&!cards[guide].picked?guide:cards.find(b=>!b.picked)?.i;
             if(i!==undefined){
               let [x,y]=spots[i];
               if(sel!==-1)ring(x,y,40);
               else ring(tray[i],460,32,x,y)
             }
           }
         }
      }
    }
 };
})();

# The Next.js route supplies the verified administrator flag, never the browser.
import json,sys,time,secrets,fcntl
from pathlib import Path as P
games,shops=json.loads(P('data.json').read_text('utf8'))
answers='112213231122321'
base='https://guokeey.cn/garden'
def save(f,d):
 tmp=P(f+'.tmp')
 tmp.write_text(json.dumps(d,ensure_ascii=False),'utf8')
 tmp.replace(f)
def token():return secrets.token_hex(12)
def check(b,msg):
 if not b:raise ValueError(msg)
import base64,math,re
origin=len(games)

def public():
 return dict(event=summary(cfg,event),school=registry['school'],logo=registry['logo'],removed=cfg['removed'],g=[{k:v for k,v in x.items() if k!='correct'} for x in games+cfg['extra']],xy=cfg['xy'],confirmed=cfg['confirmed'],revision=cfg['revision'])
def commit(changes):
 updated={**cfg,**changes,'revision':cfg['revision']+1}
 save(configfile,updated);cfg.update(updated)
def validpoint(pt):
 return isinstance(pt,list) and len(pt)==2 and all(type(x) in (int,float) and math.isfinite(x) and 0<=x<=100 for x in pt)
def clean(value,limit):
 check(isinstance(value,str) and 0<len(value.strip())<=limit,'请检查必填项和字数')
 v=value.strip()
 check(v[0] not in '=+-@' and not re.search(r"""[<>"'&\x00-\x1f]""",v),'文字中请勿使用英文引号、尖括号、换行或 &')
 return v
def upload(encoded,kind):
 raw=base64.b64decode(encoded,validate=True)
 if kind=='jpg':check(raw.startswith(b'\xff\xd8\xff') and len(raw)<=1200000,'请换一张较小的图片')
 else:check((raw[:3]==b'ID3' or (raw[:1]==b'\xff' and raw[1]&224==224)) and len(raw)<=3000000,'请上传 3 MB 以内的 MP3')
 name='media/'+token()+'.'+kind
 P('media').mkdir(exist_ok=True);P(name).write_bytes(raw)
 return name
def change_map(d,local):
 cl=teacher(d.get('key'))
 check(local or cl,'请先登录教师看板')
 check(d.get('revision')==cfg['revision'],'其他老师已更新地图，请重新进入后操作')
 allstations=games+cfg['extra'];total=len(allstations)
 removed=cfg['removed'][:]
 def permit(n,gate=False):
  check(type(n) is int and 1<=n<=total+(2 if gate and local else 0),'请选择可操作的站点')
  check(local or allstations[n-1]['k']==cl,'只可管理本班的打卡点')
 if d['a']=='movePins':
  xy=[pt[:] for pt in cfg['xy']]
  moves=d.get('moves')
  check(isinstance(moves,list) and len(moves)<=len(xy),'位置无效')
  for move in moves:
   n=move['n'];permit(n,True)
   check(n not in removed,'该活动已删除')
   check(validpoint(move.get('pt')),'位置无效')
   xy[n-1]=move['pt']
  for move in moves:
   n=move['n']
   check(not any(i!=n and i not in removed and math.dist(xy[n-1],pt)<3 for i,pt in enumerate(xy,1)),'与其他点位太近，请重新调整')
  commit(dict(xy=xy,confirmed=cfg['confirmed'] or bool(local and d.get('confirmMap'))))
 else:
  n=d.get('n');permit(n)
  if d['a']=='removeStation':
   check(n not in removed,'活动已删除')
   limit=max([cfg['goal']]+[p['goal'] for p in db.values() if p['start'] and not p['end']]);check(total-len(removed)>limit,'请保留至少 %d 站，确保已出发的家庭能完赛'%limit)
   removed.append(n)
  else:
   check(n in removed,'该活动已在地图中')
   removed.remove(n)
  commit(dict(removed=removed))
 return public()


def station(d,local):
 cl=teacher(d.get('key'));check(local or cl,'请先登录教师账号')
 n=int(d.get('n',0));idx=n-origin-1
 extra=cfg['extra'][:];prev={}
 if n:
  check(n not in cfg['removed'],'活动已删除，请先恢复')
  check(1<=n<=origin+len(extra),'请选择已创建的活动')
  prev=(games+extra)[n-1];check(local or cl==prev['k'],'只能管理本班创建的活动')
 if d['a']=='stationInfo':
  check(n,'找不到活动')
  code=cfg['codes'][n]
  return dict(correct=prev['correct'],code=code)
 check(d.get('revision')==cfg['revision'],'有老师已更新地图，请返回看板后重新打开')
 item=d['item'];owner=item.get('k') if local else cl
 check(owner in cfg['keys'] and item.get('k')==owner,'请选择有管理权限的班级')
 check(not n or owner==prev['k'],'已建立的站点不能换班')
 data={field:clean(item.get(field),limit) for field,limit in [('t',12),('m',16),('r',100),('loc',24)]}
 check(data['t'][0] not in '=+-@' and not any(x['t']==data['t'] and int(x['n'])!=n for x in games+extra),'名称已使用或开头有特殊符号')
 pt=d.get('point');check(validpoint(pt),'请先在地图上选位置')
 check(not any(i+1!=n and i+1 not in cfg["removed"] and math.dist(pt,v)<3 for i,v in enumerate(cfg['xy'])),'与现有标记太近，请在地图上换个位置')
 q=item.get('q');correct=item.get('correct',0)
 check(isinstance(q,list) and (not q or len(q)==4),'请填写题目和三个选项')
 if q:
  q=[clean(x,46 if not i else 22) for i,x in enumerate(q)]
  check(len(set(q[1:]))==3 and correct in (1,2,3),'请填写三个不同的选项，并选择正确答案')
 kind=item.get('kind');check(kind in (1,2),'请选择活动分类')
 pic=prev.get('pic','sheep.svg');voice=prev.get('voice','')
 if item.get('cover')!='keep':
  cover=int(item['cover']);check(0<=cover<=origin,'请选择配图')
  pic=f'art/{cover}.svg' if cover else 'sheep.svg'
 if d.get('image'):pic=upload(d['image'],'jpg')
 if d.get('removeVoice') or (prev and data['r']!=prev['r']):voice=''
 if d.get('audio'):voice=upload(d['audio'],'mp3')
 pos=cfg['xy'][:];codes=cfg['codes'][:]
 if not n:
  n=origin+len(extra)+1
  code=secrets.token_hex(3)
  while code in codes:code=secrets.token_hex(3)
  codes.insert(-1,code);pos.insert(-2,pt);extra.append({});idx=len(extra)-1
 pos[n-1]=pt
 revised=dict(data,n=str(n),k=owner,q=q,correct=correct if q else 0,kind=kind,pic=pic,voice=voice)
 if n<=origin:games[n-1]=revised
 else:extra[idx]=revised
 commit(dict(original=games,extra=extra,xy=pos,codes=codes))
 return dict(public(),n=n)
from datetime import date
import copy
DEFAULT='咩咩迎新年 · 科探游玩园'

def load_file(file,default):
 return json.loads(P(file).read_text('utf8')) if P(file).exists() else default

def init_context(req):
 global games,registry,cfg,db,person,event,configfile,recordfile,base,permit_classes
 person=req.get('actor') or ''
 event=req['payload'].get('event','main')
 root=load_file('config.json',{})
 registry=load_file('garden-office.json',dict(school='国科温州第二幼儿园',logo='logo.jpg',keys=root['keys'],sizes={c:0 for c in root['keys']},events=['main'],requests={},rev=0))
 check(event in registry['events'],'找不到该场活动')
 configfile='config.json' if event=='main' else 'config-'+event+'.json'
 recordfile='records.json' if event=='main' else 'records-'+event+'.json'
 base='https://guokeey.cn/garden'+('' if event=='main' else '?event='+event)
 cfg=load_file(configfile,{})
 cfg.setdefault('removed',[]);cfg.setdefault('extra',[]);cfg.setdefault('revision',0)
 games=copy.deepcopy(cfg.get('original',json.loads(P('data.json').read_text('utf8'))[0]))
 for i,o in enumerate(games,1):
  o.setdefault('loc','');o.setdefault('kind',2 if i in (6,7,11) else 1);o.setdefault('correct',int(answers[i-1]))
  o.setdefault('pic','art/'+str(i)+'.svg');o.setdefault('voice',str(i)+'.mp3')
 cfg.setdefault('name',DEFAULT);cfg.setdefault('date','');cfg.setdefault('goal',4)
 cfg.setdefault('status','open');cfg.setdefault('classes',list(cfg['keys']))
 cfg['keys']=registry['keys']
 db=load_file(recordfile,{})
 for p in db.values():
  if p['start']:p.setdefault('goal',4)
  p.setdefault('history',[])
  p.setdefault('times',{})
 my=registry['requests'].get(person,{})
 permit_classes=my.get('classes',[]) if my.get('status')=='approved' else []

def save_registry():
 registry['rev']+=1
 save('garden-office.json',registry)

def summary(c,ident):
 return dict(id=ident,name=c.get('name',DEFAULT),date=c.get('date',''),goal=c.get('goal',4),classes=c.get('classes',list(c['keys'])),status=c.get('status','open'),count=len(c['codes'])-2-len(c['removed']))

def rights(d):
 via=next((c for c,v in registry['keys'].items() if v==d.get('key')),None)
 return [via] if via else permit_classes

def teacher(key):
 choices=rights({'key':key})
 return selected if selected in choices else (choices[0] if choices else None)

def directory(d,admin):
 mine=registry['requests'].get(person)
 data=dict(signed=bool(person),admin=admin,mine=mine,allowed=rights(d),classes=list(registry['keys']),school=registry['school'],logo=registry['logo'],rev=registry['rev'])
 if admin or rights(d):
  data.update(sizes=registry['sizes'],events=[summary(cfg if i==event else load_file('config.json' if i=='main' else 'config-'+i+'.json',{}),i) for i in registry['events']])
 if admin:data.update(requests=list(registry['requests'].values()),keys=registry['keys'])
 return data

def validate_list(v,choices):
 check(isinstance(v,list) and 0<len(v)<=len(choices) and all(isinstance(x,str) and x in choices for x in v),'请至少选择一个有效班级')
 return list(dict.fromkeys(v))

def office(d,admin):
 a=d['a']
 if a=='office':return directory(d,admin)
 if a=='apply':
  check(person and not admin,'请使用园所账号登录')
  prev=registry['requests'].get(person,{})
  check(prev.get('status') not in ('approved','disabled','pending'),'申请已处理或正在审核，请刷新')
  classes=validate_list(d['classes'],registry['keys'])
  registry['requests'][person]=dict(id=prev.get('id') or secrets.token_hex(5),name=clean(d['name'],18),requested=classes,classes=[],status='pending',note='',at=int(time.time()))
  save_registry();return directory(d,admin)
 check(admin,'仅限园所负责人操作')
 check(d.get('rev')==registry['rev'] and d.get('revision')==cfg['revision'],'资料有更新，请刷新后重试')
 if a=='review':
  record=next((x for x in registry['requests'].values() if x['id']==d['id']),None)
  check(record and d['status'] in ('approved','disabled','returned'),'找不到申请')
  if d['status']=='approved':record['classes']=validate_list(d['classes'],registry['keys'])
  record.update(status=d['status'],note=clean(d['note'],80) if d.get('note') else '')
  save_registry()
 elif a=='school':
  registry['school']=clean(d['school'],32)
  check(isinstance(d['sizes'],dict) and len(d['sizes'])<=120,'请检查班级表')
  for c,v in d['sizes'].items():
   check(clean(c,14)==c and c[0] not in '=+-@' and c not in ('__proto__','constructor','prototype') and type(v) is int and 0<=v<=999,'请核对班级名称及人数')
   registry['sizes'][c]=v
   registry['keys'].setdefault(c,secrets.token_hex(6))
  if d.get('logo'):registry['logo']=upload(d['logo'],'jpg')
  elif d.get('resetLogo'):registry['logo']='logo.jpg'
  changes=event_fields(d,cfg)
  save_registry();commit(changes)
 elif a=='createEvent':
  new=copy.deepcopy(cfg)
  new.update(event_fields(d,new))
  check(not any(x['name']==new['name'] for x in directory(d,True)['events']),'已有同名场次，请修改名称')
  new.update(status='draft',revision=0)
  seen=set()
  for ev in directory(d,True)['events']:
   seen.update(load_file('config.json' if ev['id']=='main' else 'config-'+ev['id']+'.json',{})['codes'])
  for i in range(len(new['codes'])):
   code=secrets.token_hex(3)
   while code in seen:code=secrets.token_hex(3)
   new['codes'][i]=code;seen.add(code)
  eid=secrets.token_hex(6)
  save('config-'+eid+'.json',new)
  registry['events'].append(eid);save_registry()
  return dict(id=eid)
 elif a=='status':
  check(d['status'] in ('open','closed') and cfg['status']!=d['status'],'场次状态已变更')
  commit(dict(status=d['status']))
 else:check(False,'无效操作')
 return directory(d,admin)

def event_fields(d,c):
 name=clean(d['name'],32)
 if d['date']:date.fromisoformat(d['date'])
 classes=validate_list(d['classes'],registry['keys'])
 goal=d['goal']
 check(type(goal) is int and 1<=goal<=len(c['codes'])-2-len(c['removed']),'目标不能超过开放站数')
 return dict(name=name,date=d['date'],goal=goal,classes=classes)

def previous(p):
 return {k:p[k] for k in ('start','end','seen','times','stamps','goal','vote')}

def guest(d,p,u):
 a=d['a']
 if a=='resume':
  pin=clean(d['pin'],20).lower()
  match=next(((t,row) for t,row in db.items() if row.get('transfer')==pin and row.get('expires',0)>time.time()),None)
  check(match,'接续码无效或已过期')
  u,p=match;p.pop('transfer',None);save(recordfile,db)
 if not p:return dict(p=None)
 if a=='transfer':
  pin=secrets.token_hex(5)
  p.update(transfer=pin,expires=time.time()+600)
  save(recordfile,db);return dict(pin=pin)
 if a=='again':
  check(p['end'] and p['cl'] in cfg['classes'],'请先完成本趟并确认班级已开放')
  p['history'].append(previous(p))
  p.update(start=0,end=0,seen=[],stamps=[],vote=0,times={},goal=cfg['goal'])
 if a=='scan':
  code=d['code'].strip().lower()
  check(code in cfg['codes'],'该码不属于本场，请核对现场码')
  n=cfg['codes'].index(code);check(n not in cfg['removed'],'该活动已下架，请换一站')
  if n==0:
   if not p['start']:
    check(p['cl'] in cfg['classes'],'该班未参加本场')
    p.update(start=int(time.time()),goal=cfg['goal'])
  else:
   check(p['start'],'请先扫起点码')
   if n==len(cfg['codes'])-1:
    check(len(p['stamps'])>=p['goal'],'还差 %d 枚章'% (p['goal']-len(p['stamps'])))
    if not p['end']:p['end']=int(time.time())
   elif not p['end']:
    if n not in p['seen']:
     p['seen'].append(n);p['times'][str(n)]=int(time.time())
    if not (games+cfg['extra'])[n-1]['q'] and n not in p['stamps']:p['stamps'].append(n)
 if a=='answer':
  n=int(d['n']);check(n not in cfg['removed'],'该活动已下架，请换一站');check(n in p['seen'] and not p['end'],'请先扫本站码')
  ans=str((games+cfg['extra'])[n-1]['correct'])
  check(ans!='0' and str(d['v'])==ans,'再观察一下，换个答案试试')
  if n not in p['stamps']:p['stamps'].append(n)
 if a=='vote':
  check(p['end'] and type(d['n']) is int and (d['n']==0 or d['n'] in p['stamps'] and d['n'] not in cfg['removed']),'只能为已集章的游戏投票')
  p['vote']=d['n']
 if a in ('scan','answer','vote','again'):save(recordfile,db)
 return dict(u=u,p={k:v for k,v in p.items() if k not in ('transfer','expires')},n=n if a=='scan' else None,revision=cfg['revision'])

def api(d,local):
 global selected
 selected=d.get('asClass')
 a=d['a'];k=d.get('key','');u=d.get('u','');p=db.get(u)
 if a in ('office','apply','review','school','createEvent','status'):return office(d,local)
 if a in ('movePins','removeStation','restoreStation'):return change_map(d,local)
 if a=='version':return dict(revision=cfg['revision'])
 if a=='info':return dict(public(),b=shops,base=base,local=local)
 if a in ('stationSave','stationInfo'):return station(d,local)
 if a in ('stats','overview'):
  cl=teacher(k);check(local or cl,'请核对带班口令或等待审批')
  check(a!='overview' or local,'仅限负责人查看')
  rows=[{k:v for k,v in r.items() if k not in ('transfer','expires') and (a!='overview' or k not in ('name','id'))} for r in db.values() if local or r['cl']==cl]
  return dict(public(),teacher=cl,rows=rows,keys=registry['keys'] if local and a=='stats' else {},codes=cfg['codes'] if local and a=='stats' else [])
 if a in ('join','scan','answer','vote','again'):check(cfg['status']=='open','本场尚未开放或已经结束')
 if a=='join':
  check(len(db)<5000 or p,'报名人数已达上限，请联系老师')
  if not p:
   check(isinstance(d['name'],str) and d['cl'] in cfg['classes'] and 0<len(d['name'].strip())<=12,'请选择参加本场的班级并填昵称')
   u=token();p=dict(cl=d['cl'],name=d['name'].strip(),id=secrets.token_hex(4),start=0,end=0,seen=[],stamps=[],vote=0,times={},history=[])
   db[u]=p;save(recordfile,db)
 return guest(d,p,u)



if __name__ == '__main__':
 with open('.lock','a') as lock:
  fcntl.flock(lock,fcntl.LOCK_EX)
  try:
   req=json.load(sys.stdin)
   init_context(req)
   result=api(req['payload'],req['admin'])
  except (KeyError,TypeError,IndexError,ValueError,AttributeError,OverflowError) as exc:
   result={'error':str(exc) if type(exc)==ValueError and str(exc) and '\u4e00'<=str(exc)[0]<='\u9fff' else '请检查填写的内容'}
  print(json.dumps(result,ensure_ascii=False))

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
 return dict(removed=cfg['removed'],g=games+[{k:v for k,v in x.items() if k!='correct'} for x in cfg['extra']],xy=cfg['xy'],confirmed=cfg['confirmed'],revision=cfg['revision'])
def commit(changes):
 updated={**cfg,**changes,'revision':cfg['revision']+1}
 save('config.json',updated);cfg.update(updated)
def teacher(key):
 return next((c for c,v in cfg['keys'].items() if v==key),None)
def validpoint(pt):
 return isinstance(pt,list) and len(pt)==2 and all(type(x) in (int,float) and math.isfinite(x) and 0<=x<=100 for x in pt)
def clean(value,limit):
 check(isinstance(value,str) and 0<len(value.strip())<=limit,'请检查必填项和字数')
 v=value.strip()
 check(not re.search(r"""[<>"'&\x00-\x1f]""",v),'文字中请勿使用英文引号、尖括号、换行或 &')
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
   check(total-len(removed)>4,'需要保留至少 4 站，家庭才能完赛')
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
  check(0<=idx<len(extra),'请选择已创建的活动')
  prev=extra[idx];check(local or cl==prev['k'],'只能管理本班创建的活动')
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
 if d.get('removeVoice'):voice=''
 if d.get('audio'):voice=upload(d['audio'],'mp3')
 pos=cfg['xy'][:];codes=cfg['codes'][:]
 if not n:
  n=origin+len(extra)+1
  code=secrets.token_hex(3)
  while code in codes:code=secrets.token_hex(3)
  codes.insert(-1,code);pos.insert(-2,pt);extra.append({});idx=len(extra)-1
 pos[n-1]=pt
 extra[idx]=dict(data,n=str(n),k=owner,q=q,correct=correct if q else 0,kind=kind,pic=pic,voice=voice)
 commit(dict(extra=extra,xy=pos,codes=codes))
 return dict(public(),n=n)
def api(d,local):
 a=d['a'];k=d.get('key','');u=d.get('u','');p=db.get(u)
 if a in ('movePins','removeStation','restoreStation'):return change_map(d,local)
 if a=='version':return dict(revision=cfg['revision'])
 if a=='info':return dict(public(),b=shops,base=base,local=local)
 if a in ('stationSave','stationInfo'):return station(d,local)
 if a=='stats':
  cl=next((c for c,v in cfg['keys'].items() if v==k),None)
  check(local or cl,'请核对带班口令')
  return dict(public(),teacher=cl,rows=[r for r in db.values() if not cl or r['cl']==cl],keys=cfg['keys'] if local else {},codes=cfg['codes'] if local else [])
 if a=='join':
  check(len(db)<5000 or p,'报名人数已达上限，请联系老师')
  if p:return dict(u=u,p=p)
  check(isinstance(d['name'],str) and d['cl'] in cfg['keys'] and 0<len(d['name'].strip())<=12,'请选择班级并填昵称')
  u=token();p=dict(cl=d['cl'],name=d['name'].strip(),id=secrets.token_hex(4),start=0,end=0,seen=[],stamps=[],vote=0)
  db[u]=p;save('records.json',db)
 if not p:return dict(p=None)
 if a=='scan':
  code=d['code'].strip().lower()
  check(code in cfg['codes'],'请核对码牌上的六位码')
  n=cfg['codes'].index(code);check(n not in cfg['removed'],'该活动已下架，请换一站')
  if n==0:
   if not p['start']:p['start']=int(time.time())
  else:
   check(p['start'],'请先扫起点码')
   if n==len(cfg['codes'])-1:
    check(len(p['stamps'])>=4,'还差 %d 枚章'% (4-len(p['stamps'])))
    if not p['end']:p['end']=int(time.time())
   elif not p['end']:
    if n not in p['seen']:p['seen'].append(n)
    if n>origin and not cfg['extra'][n-origin-1]['q'] and n not in p['stamps']:p['stamps'].append(n)
 if a=='answer':
  n=int(d['n']);check(n not in cfg['removed'],'该活动已下架，请换一站');check(n in p['seen'] and not p['end'],'请先扫本站码')
  ans=answers[n-1] if n<=origin else str(cfg['extra'][n-origin-1]['correct'])
  check(ans!='0' and str(d['v'])==ans,'再观察一下，换个答案试试')
  if n not in p['stamps']:p['stamps'].append(n)
 if a=='vote':
  check(d['n'] not in cfg['removed'],'该活动已下架，请选择其他站点')
  check(p['end'] and not p['vote'] and type(d['n']) is int and d['n'] in p['stamps'],'只能为已集章的游戏投一票')
  p['vote']=d['n']
 if a in ('scan','answer','vote'):save('records.json',db)
 return dict(u=u,p=p,n=n if a=='scan' else None,revision=cfg['revision'])

if __name__ == '__main__':
 with open('.lock','a') as lock:
  fcntl.flock(lock,fcntl.LOCK_EX)
  cfg=json.loads(P('config.json').read_text('utf8'))
  db=json.loads(P('records.json').read_text('utf8')) if P('records.json').exists() else {}
  try:
   req=json.load(sys.stdin)
   result=api(req['payload'],req['admin'])
  except (KeyError,TypeError,IndexError,ValueError,AttributeError) as exc:
   result={'error':str(exc) if type(exc)==ValueError and str(exc) and '\u4e00'<=str(exc)[0]<='\u9fff' else '请检查填写的内容'}
  print(json.dumps(result,ensure_ascii=False))

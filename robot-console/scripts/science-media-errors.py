#!/usr/bin/env python3
"""Read-only local operator tool. Never emit raw nginx lines or unrelated journal records."""
import argparse
from collections import Counter
from datetime import datetime, timedelta, timezone
import gzip
import json
from pathlib import Path
import re
import subprocess

EVENTS = {'science_upload_failure', 'science_media_client_failure', 'science_media_read_failure'}
# Ubuntu's combined format: only timestamp and status survive this projection.
UPLOAD = re.compile(r'^\S+ \S+ \S+ \[([^\]]+)\] "POST /api/science-resources/upload(?:\?[^ "\s]*)? HTTP/[\d.]+" (\d{3}) ')

def nginx_events(files, start, end):
    for path in files:
        if not re.fullmatch(r'access\.log(?:\.\d+(?:\.gz)?)?', path.name):
            continue
        try:
            if path.stat().st_mtime < start.timestamp():
                continue
            opener = gzip.open if path.suffix == '.gz' else open
            with opener(path, 'rt', encoding='utf-8', errors='replace') as lines:
                for line in lines:
                    m = UPLOAD.match(line)
                    if not m or int(m[2]) < 400:
                        continue
                    stamp = datetime.strptime(m[1], '%d/%b/%Y:%H:%M:%S %z')
                    if start <= stamp <= end:
                        yield stamp, {'event':'science_gateway_observation', 'status':int(m[2])}
        except FileNotFoundError:  # logrotate raced the enumeration
            continue

def journal_events(lines):
    for line in lines:
        try:
            entry = json.loads(line)
            msg = json.loads(entry['MESSAGE'])
            if isinstance(msg, dict) and msg.get('event') in EVENTS:
                yield datetime.fromtimestamp(int(entry['__REALTIME_TIMESTAMP'])/1e6, timezone.utc), msg
        except (ValueError, TypeError, KeyError):
            continue

def main():
    parser = argparse.ArgumentParser(description='按时间查询科学资源后台故障（无需编号）；时间采用服务器本地时区')
    parser.add_argument('--hours', type=int, default=24)
    parser.add_argument('--since', type=datetime.fromisoformat)
    parser.add_argument('--until', type=datetime.fromisoformat)
    parser.add_argument('--source', choices=['upload','playback','client','gateway'])
    parser.add_argument('--stage'); parser.add_argument('--status',type=int)
    parser.add_argument('--summary',action='store_true')
    args = parser.parse_args(); end=(args.until or datetime.now()).astimezone(); start=args.since.astimezone() if args.since else end-timedelta(hours=args.hours)
    if start >= end: parser.error('起始时间必须早于结束时间')
    sources=dict(upload='science_upload_failure',playback='science_media_read_failure',client='science_media_client_failure',gateway='science_gateway_observation')
    rows=[]
    if args.source != 'gateway':
        with subprocess.Popen(['journalctl','-u','guoke-web','--since',f'@{int(start.timestamp())}','--until',f'@{int(end.timestamp())+1}','--no-pager','-o','json','--output-fields=MESSAGE'],stdout=subprocess.PIPE, text=True) as p:
            rows.extend((dt,msg) for dt,msg in journal_events(p.stdout) if start <= dt <= end)
            if p.wait(): raise SystemExit('无法读取服务日志')
    if args.source in (None, 'gateway'):
        rows.extend(nginx_events(Path('/var/log/nginx').glob('access.log*'),start,end))
    counts=Counter()
    for dt,msg in sorted(rows,key=lambda row: row[0]):
        if (args.source and sources[args.source]!=msg['event']) or (args.status and args.status!=msg.get('status')) or (args.stage and args.stage!=msg.get('stage')): continue
        if args.summary: counts[(msg['event'],msg.get('stage','-'),msg.get('issue') or msg.get('reason','-'),msg.get('status'))]+=1
        else: print(json.dumps({'time':dt.astimezone().isoformat(timespec='seconds'),**msg},ensure_ascii=False))
    for (source,stage,reason,status),count in counts.most_common(): print(f'{count}\t{source}\t{stage}\t{reason}\t{status}')

if __name__ == '__main__': main()

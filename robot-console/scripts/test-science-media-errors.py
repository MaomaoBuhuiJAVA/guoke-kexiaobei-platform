import gzip
import importlib.util
import json
from datetime import datetime, timezone, timedelta
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('errors', Path(__file__).with_name('science-media-errors.py'))
errors = importlib.util.module_from_spec(spec)
spec.loader.exec_module(errors)

class OperatorQuery(unittest.TestCase):
    def test_only_upload_status_survives_rotated_gateway_log(self):
        now = datetime.now(timezone.utc).replace(microsecond=0)
        stamp = now.strftime('%d/%b/%Y:%H:%M:%S %z')
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp)/'access.log.1.gz'
            with gzip.open(path, 'wt') as f:
                for url,status in [('/api/science-resources/upload?secret=x',413),('/private',502),('/api/science-resources/upload',201)]:
                    print(f'192.0.2.1 - - [{stamp}] "POST {url} HTTP/1.1" {status} 0 "secret"',file=f)
            rows = list(errors.nginx_events([path], now-timedelta(seconds=1),now+timedelta(seconds=1)))
            self.assertEqual(rows,[(now,{'event':'science_gateway_observation','status':413})]);self.assertEqual(list(errors.nginx_events([path],now-timedelta(hours=2),now-timedelta(hours=1))),[])
    def test_only_projected_application_events(self):
        event={'event':'science_upload_failure','stage':'video_frame'}
        lines=[json.dumps({'MESSAGE':json.dumps(value),'__REALTIME_TIMESTAMP':'1000000'}) for value in ['secret',event,{'event':'private'}]]
        self.assertEqual([msg for _,msg in errors.journal_events(lines)], [event])

if __name__ == '__main__': unittest.main()

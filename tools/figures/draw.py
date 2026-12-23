# Copied from royal-squad-combat. Paid image calls on fal, several at once; each call's price goes to art/calls.jsonl.
#   python3 -I tools/figures/draw.py jobs.json      jobs: [{"out": "path-without-ext", "note": "...", "input": {...}}]
import base64, json, mimetypes, sys, time, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
EP = 'google/nano-banana-3/edit'


def inline(v):
    if isinstance(v, str) and v.startswith('file:'):
        return f'data:{mimetypes.guess_type(v[5:])[0]};base64,' + base64.b64encode(open(v[5:], 'rb').read()).decode()
    if isinstance(v, list): return [inline(x) for x in v]
    return v


def call(url, body=None):
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body else None, headers={'Content-Type': 'application/json'}, method='POST' if body else 'GET')
    with urllib.request.urlopen(req, timeout=180) as r: return json.load(r), dict(r.headers)


def run(job):
    t0 = time.time()
    try:
        sub, _ = call(f'https://queue.fal.run/{EP}', {k: inline(v) for k, v in job['input'].items()})
        while True:
            st, _ = call(sub['status_url'])
            if st['status'] == 'COMPLETED': break
            if time.time() - t0 > 900: return job['out'] + ' TIMEOUT'
            time.sleep(4)
        res, h = call(sub['response_url'])
    except urllib.error.HTTPError as e:
        return f'{job["out"]} FAILED {e.code} {e.read().decode()[:300]}'
    urllib.request.urlretrieve(res['images'][0]['url'], job['out'] + '.png')
    units = next((v for k, v in h.items() if k.lower() == 'x-fal-billable-units'), None)
    row = dict(out=job['out'], note=job.get('note', ''), usd=float(units) if units else None, usage=res.get('usage'), secs=round(time.time() - t0))
    with open('art/calls.jsonl', 'a') as f: f.write(json.dumps(row) + '\n')
    return f'{job["out"]} ${units} {row["secs"]}s'


with ThreadPoolExecutor(6) as ex:
    for r in ex.map(run, json.load(open(sys.argv[1]))): print(r, flush=True)

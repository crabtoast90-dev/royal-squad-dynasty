# Paid fal calls for the art direction pictures (art.html). The same purse as castle-3d.html: its cap ($30, raised by Brian on 2026-12-27) counted both ledgers; $20 more for the film test, by Brian on 2026-12-29, of which $9.27 were used and the rest given back; then about $1.60 for side attacks and two walks).   python3 -I tools/art/gen.py jobs.json
# A job: {"ep": "...", "input": {...}, "out": "hero/fight3d/x", "note": "what it is", "max": 0.2}   "file:<path>" in the input is sent inline. "max" is the most the call can cost.
import base64, json, mimetypes, os, sys, threading, time, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
LEDGER, STOP, BEFORE = 'hero/art/calls.jsonl', 27.39, 13.22
lock = threading.Lock(); held = [0.0]
PER_SEC = {'minimax/h3-max-turbo/image-to-video': {'480P': .025, '768P': .04, '1080P': .08}, 'minimax/h3-max/image-to-video': {'768P': .08, '1080P': .16}, 'meta/muse-video-2/image-to-video': {'720p': .08}, 'kling/v4.5-preview/image-to-video': {'480p': .066, '1080p': .246}}
FLAT = {}


def price(ep, i):
    """The listed price of a call (fal pages, 2026-12-26)."""
    if 'seedream' in ep:
        z = i.get('image_size'); small = isinstance(z, dict) and z['width'] * z['height'] <= 1536 * 1536
        return ((.0675 if small else .135) * i.get('num_images', 1)) + .0045 * max(0, len(i.get('image_urls', [])) - 1)
    if 'sound-effects' in ep: return .002 * max(1, round(i['duration_seconds'] + .49))
    if 'tripo3d/h3.5' in ep: return {'standard': .4, 'detailed': .5, 'extreme': .6}[i.get('texture_quality', 'standard')] + (.15 if i.get('geometry_quality') == 'detailed' else 0)


def inline(v):
    if isinstance(v, str) and v.startswith('file:'): return f'data:{mimetypes.guess_type(v[5:])[0]};base64,' + base64.b64encode(open(v[5:], 'rb').read()).decode()
    if isinstance(v, dict): return {k: inline(x) for k, x in v.items()}
    return [inline(x) for x in v] if isinstance(v, list) else v


def call(url, body=None):
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body else None, headers={'Content-Type': 'application/json'}, method='POST' if body else 'GET')
    with urllib.request.urlopen(req, timeout=300) as r: return json.load(r), dict(r.headers)


def spent(): return sum(json.loads(l)['usd'] for l in open(LEDGER)) if os.path.exists(LEDGER) else 0


def log(row):
    with open(LEDGER, 'a') as f: f.write(json.dumps(row) + '\n')
    n, t = sum(1 for _ in open(LEDGER)), spent(); L = open('COSTS.md').read().split('\n'); i = max(k for k, l in enumerate(L) if l.startswith('2026-')) + 1
    L.insert(i, f"{time.strftime('%Y-%m-%d')} | fal | Art direction, call {n}: {row['note']} ({row['ep']}) | ${row['usd']:.3f} | ${BEFORE + t:.2f} (art direction ${t:.2f})"); open('COSTS.md', 'w').write('\n'.join(L))


def media(o):
    if isinstance(o, dict):
        if isinstance(o.get('url'), str): yield o['url']
        else:
            for v in o.values(): yield from media(v)
    elif isinstance(o, list):
        for v in o: yield from media(v)


def run(j):
    t0, ep, inp = time.time(), j['ep'], j['input']; most = price(ep, inp) or j.get('max', 0)
    if ep in PER_SEC: most = PER_SEC[ep][inp['resolution']] * inp['duration']
    if ep in FLAT: most = FLAT[ep]
    if most > 2: return j['out'] + ' NOT SENT: over $2'
    with lock:
        if spent() + held[0] + most > STOP: return j['out'] + ' NOT SENT: the budget is used up'
        held[0] += most
    try:
        os.makedirs(os.path.dirname(j['out']), exist_ok=True); sub, _ = call('https://queue.fal.run/' + ep, inline(inp)); st = {}; open('hero/art/requests.txt', 'a').write(j['out'] + ' ' + sub['response_url'] + '\n')      # so that a paid result can always be fetched again
        while st.get('status') != 'COMPLETED':
            if time.time() - t0 > 1500: raise TimeoutError
            time.sleep(4); st, _ = call(sub['status_url'])
        res, h = call(sub['response_url']); units = next((v for k, v in h.items() if k.lower() == 'x-fal-billable-units'), None)
        usd = float(units) if units and 'gpt-image' in ep else most
        with lock: log(dict(out=j['out'], ep=ep, note=j['note'], usd=usd, units=units, secs=round(time.time() - t0), server=(st.get('metrics') or {}).get('inference_time')))
        json.dump(res, open(j['out'] + '.result.json', 'w')); saved = []
        for i, u in enumerate(dict.fromkeys(media(res))):
            p = j['out'] + (f'-{i + 1}' if i else '') + (os.path.splitext(u.split('?')[0])[1] or '.bin'); urllib.request.urlretrieve(u, p); saved.append(p)
        return f"{' '.join(saved)} ${usd:.3f} units={units} {round(time.time() - t0)}s"
    except urllib.error.HTTPError as e: return f"{j['out']} FAILED {e.code} {e.read().decode()[:400]}"
    except Exception as e: return f"{j['out']} FAILED {type(e).__name__} {e}"
    finally:
        with lock: held[0] -= most


with ThreadPoolExecutor(8) as ex:
    for r in ex.map(run, json.load(open(sys.argv[1]))): print(r, flush=True)
print(f'spent ${spent():.2f} of ${STOP}')

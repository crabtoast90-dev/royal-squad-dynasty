# Paid sound calls on fal (ElevenLabs Sound Effects v3); each call's price goes to art/calls.jsonl.  python3 -I tools/sound/sfx.py jobs.json
import json, sys, time, urllib.request
def call(url, body=None):
    r = urllib.request.Request(url, data=json.dumps(body).encode() if body else None, headers={'Content-Type': 'application/json'}, method='POST' if body else 'GET')
    with urllib.request.urlopen(r, timeout=120) as x: return json.load(x), dict(x.headers)
for j in json.load(open(sys.argv[1])):
    s, _ = call('https://queue.fal.run/elevenlabs/sound-effects/v3', j['input'])
    while call(s['status_url'])[0]['status'] != 'COMPLETED': time.sleep(2)
    res, h = call(s['response_url']); a = res['audio']; urllib.request.urlretrieve(a['url'], j['out'] + '.mp3')
    u = next((v for k, v in h.items() if k.lower() == 'x-fal-billable-units'), None); open('art/calls.jsonl', 'a').write(json.dumps(dict(out=j['out'], note=j['note'], units=u, model='elevenlabs/sound-effects/v3')) + '\n'); print(j['out'], 'units', u, flush=True)

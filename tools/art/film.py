# The film test: the Rogue's run and Knives as video, painted over the puppet (tools/art/puppet) from five sides.   python3 -I tools/art/film.py <puppet folder> turn > jobs.json, then gen.py
import json, sys
from PIL import Image
D, what = sys.argv[1], sys.argv[2:]; O = 'hero/art/film/'; VIEWS = [0, 45, 90, 135, 180]
WHO = 'an adult woman with long blue hair in a high ponytail, tan skin, violet eyes, face uncovered, no hood, a ragged crimson half-cloak over one shoulder with torn tails, dark brown leathers with belts and buckles, steel forearm guards and knee plates, one long curved dagger in each hand'
PLACE = {0: (0, 0), 45: (1, 0), 90: (2, 0), 135: (.5, 1), 180: (1.5, 1)}
def turn():
    W = Image.new('RGB', (2560, 1440), (0, 177, 64))
    for v, (c, r) in PLACE.items(): W.paste(Image.open(f'{D}/f{v}/003.jpg').resize((720, 720), Image.LANCZOS), (int(67 + c * 853), r * 720))
    W.resize((1536, 864), Image.LANCZOS).save('hero/art/film/guide-turn.jpg', quality=92)
    p = ('One picture with five drawings of ONE figure, frozen in one single pose and seen from five sides, three on top and two below, on a completely flat, even, bright green background (hex 00B140), no floor, no shadow on the ground, no text, no frame. '
     'The FIRST reference picture shows a rough 3D dummy in that pose from the five sides. Paint the real character over each dummy: exactly the same place, size, direction, pose, bend of every limb and outline of the whole body, but natural anatomy, real hands and boots. Top left she is seen from the front, top middle from the front at an angle, top right exactly from the side, bottom left from behind at an angle, bottom right from straight behind. '
     f'She is the woman of the SECOND reference picture, exactly on model in all five: {WHO}. The dummy\'s red cloth is the half-cloak, its blue rope is the ponytail. '
     'It is ONE body turned round: cloak, belts, plates, hair and daggers sit in the same places in all five, and the light always comes from the upper left of the picture. '
     'Painting style of the THIRD reference picture: hand-drawn dark fantasy anime, confident black ink contours of changing thickness, painted cel shading with clear light and dark planes, dry brush texture, warm rim light. No green on the figure. No motion smears.')
    return dict(ep='openai/gpt-image-2.6/sunburst/edit', input=dict(prompt=p, image_urls=['file:hero/art/film/guide-turn.jpg', 'file:hero/art/paper/ref-rogue.jpg', 'file:hero/art/drawn/ref-rogue-act-front.jpg'], image_size=dict(width=2560, height=1440), quality='xhigh', reasoning_effort='high', output_format='png'), out=O + 'turn', note='film test: the Rogue in one pose from five sides', max=.2)
def start(v): # the painted figure of one side alone on green, in the frame of the puppet's clip
    c, r = PLACE[v]; x = int(67 + c * 853); m = Image.open(O + 'turn.webp').convert('RGBA').crop((x - 20, r * 720, x + 740, r * 720 + 720)); b = Image.new('RGBA', (760, 720), (0, 177, 64, 255)); b.alpha_composite(m)
    f = f'{O}start-{v}.jpg'; b.crop((20, 0, 740, 720)).convert('RGB').resize((960, 960), Image.LANCZOS).save(f, quality=94); return 'file:' + f
SIDE = {0: 'from the front, coming straight towards us', 45: 'from the front at an angle, facing the lower left', 90: 'exactly from the side, facing left', 135: 'from behind at an angle, facing the upper left, away from us', 180: 'from straight behind, facing away from us'}
def sides(): m = Image.open(O + 'turn.webp').convert('RGBA'); b = Image.new('RGBA', m.size, (0, 177, 64, 255)); b.alpha_composite(m); b.convert('RGB').resize((1920, 1080), Image.LANCZOS).save(O + 'sides.jpg', quality=93)
def words(v): return (f'@Video1 shows a rough 3D dummy seen {SIDE[v]}: it stands ready, runs on the spot, stops, stands ready, then makes one fast thrust with the right dagger and one with the left, and stands ready again. @Image2 shows the character from five sides. Replace the dummy with the painted character of @Image1: {WHO}. '
    'Keep the motion of @Video1 exactly, frame by frame: the same timing, the same pose of every limb, the same turn of hips and shoulders, the same size and place in the picture, the camera locked. The dummy\'s red cloth is her torn half-cloak and its blue rope is her long ponytail: they stream and swing as in the video. '
    'She stays exactly on model in every frame, natural anatomy, plain brown leather boots with buckles up to the steel knee plates, both daggers always in her hands, her whole body always inside the picture. Look: hand-drawn dark fantasy anime, confident black ink contours, painted cel shading with clear light and dark planes as in @Image1, light always from the upper left; crisp drawing, no motion blur, no glow, no sparks. '
    'The background stays one completely flat, even, bright green (hex 00B140), no floor, no shadow, nothing else in the picture.')
def clip(how, v, n=1):
    V, s = f'file:{D}/puppet-{v}.mp4', start(v); P = words(v); sec = 124 / 24; more = 'file:' + O + 'sides.jpg'
    t = 960 * 960 * 2 * sec * 24 / 1024 / 1000
    ep, i, usd = {
     'k4': ('kling/v4/video-to-video/edit', dict(prompt=P, video_url=V, image_urls=[s, more], resolution='720p'), .094 * 2 * 5.2),
     'k4f': ('kling/v4/flash/video-to-video', dict(prompt=P, video_url=V, image_urls=[s, more]), .063 * 2 * 5.2),
     'o3': ('fal-ai/kling-video/o3/standard/video-to-video/edit', dict(prompt=P, video_url=V, image_urls=[s, more], keep_audio=False), .126 * 5.2),
     'mc': ('fal-ai/kling-video/v3/standard/motion-control', dict(prompt='A painted anime woman runs on the spot, stops and thrusts with her daggers. Hand-drawn ink and cel shading, flat green background, locked camera.', image_url=s, video_url=V, character_orientation='video', keep_original_sound=False), .126 * 5.2),
     'sf': ('bytedance/seedance-2.6/flash/reference-to-video', dict(prompt=P, task='editing', video_urls=[V], image_urls=[s, more], resolution='720p', generate_audio=False, bitrate_mode='high'), .0056 * t),
     'sd': ('bytedance/seedance-2.6/reference-to-video', dict(prompt=P, task='editing', video_urls=[V], image_urls=[s, more], resolution='720p', generate_audio=False, bitrate_mode='high'), .0140 * t),
     'h3': ('minimax/h3-max/3d-to-video', dict(prompt=P.replace('@Video1', 'the video').replace('@Image1', 'the first reference picture'), video_url=V, reference_image_urls=[s, more], resolution='768P'), 1.35)}[how]
    return dict(ep=ep, input=i, out=f'{O}{how}-{v}-{n}', note=f'film test: run and Knives seen at {v} degrees, try {n}', max=round(usd, 3))
if __name__ == '__main__':
    if 'turn' not in what: sides()
    print(json.dumps([globals()[w[0]](*[int(x) if x.isdigit() else x for x in w[1:]]) for w in (x.split(':') for x in what)]))

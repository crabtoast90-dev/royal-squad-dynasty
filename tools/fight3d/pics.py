# One class's part pictures from its concept.   python3 -I tools/fight3d/pics.py <class> <round 1|2> > jobs.json     Round 1: front of each part. Round 2: back and left side of body and head, from the front ones.
import json, sys
END = ' Same painting style, plain flat light grey background, soft even light, no shadow, no text.'
POSE = 'Both arms are held straight and stretched out diagonally down and away from the body at 40 degrees, with clear space between arm and body. Hands are closed fists, thumbs forward. Legs straight, feet slightly apart, clear space between the legs.'
SPEC = {
    'knight': dict(src='concept-2', name='Knight',
        body='Redraw this suit of armour as an empty suit without its helmet and without its shoulder plates: the body only, from the collar down to the feet, front view, full figure. Recolour every black plate to bright polished silver-white steel; keep the gold edges and keep the inlaid glass panels deep crimson and ruby red. The upper arms are covered by simple close-fitting round silver steel sleeves. Both arms are held straight and stretched out diagonally down and away from the body at 40 degrees, with clear space between arm and body. Hands are closed fists in steel gauntlets, thumbs forward. Legs straight, feet slightly apart, clear space between the legs. No head, no helmet, no neck, no shoulder plates, no cape, no skirt, no weapon.',
        head='Draw only the helmet of this knight, large, front view, exactly level, nothing below the neck. Recolour the helmet to bright polished silver-white steel with gold edges and a glowing amber eye slit. The tall swept crest is a solid plume of crimson red feathers with golden edges, not fire, standing high and sweeping back.',
        paul='Draw only one of the large rounded shoulder plates of this armour, on its own, seen straight from the outside, dome upwards. Bright polished silver-white steel, thick gold edges, one big crimson stained glass panel. Two layered plates below the dome. A closed solid object, no arm in it, no strap.',
        weapon='Draw only a huge two-handed knight greatsword that belongs with this armour, on its own, standing perfectly vertical, point up, seen flat from the broad side, whole sword in the picture. Broad straight bright silver blade with a glowing crimson glass strip down the middle, gold crossguard, long dark red two-handed grip, gold pommel. No hand, no scabbard.'),
    'paladin': dict(src='concept', name='Paladin',
        body='Redraw this suit of armour as an empty suit without its helmet, without the sun disc and without its shoulder plates: the body only, from the collar down to the feet, front view, full figure. Same ivory white and gold armour with glowing yellow glass panels, very broad and heavy. Remove the hanging cloth at the waist: short fitted hip plates instead. The upper arms are covered by simple round ivory steel sleeves. ' + POSE + ' No head, no helmet, no neck, no shoulder plates, no cape, no skirt, no weapon.',
        head='Draw only the ivory and gold helmet of this holy warrior with the big flat golden sunburst disc of pointed rays standing behind it, large, front view, exactly level, nothing below the neck.',
        paul='Draw only one of the huge square rounded shoulder plates of this armour, on its own, seen straight from the outside, dome upwards. Ivory white enamel, thick gold edges, a big gold sun star in the middle. A closed solid object, no arm in it, no strap.',
        weapon='Draw only a huge two-handed war hammer that belongs with this armour, on its own, standing perfectly vertical, head up, seen flat from the broad side, whole hammer in the picture. A very big heavy rectangular golden and ivory hammer head with glowing yellow glass faces, a long ivory shaft with gold rings, a gold pommel. No hand.'),
    'rogue': dict(src='concept', name='Rogue',
        body='Redraw this outfit as an empty outfit without the hood and without the head: the body only, from the collar down to the feet, straight front view, full figure, slim, light, adult proportions. Recolour it: the black becomes rich deep crimson red leather, the plates become pale rose-silver metal, edges and inlays stay bright glowing pink. Shoulders are small, smooth and close-fitting, without spikes. ' + POSE + ' No head, no hood, no neck, no cape, no skirt, no weapon.',
        head='Draw only the hood of this assassin, large, straight front view, exactly level, nothing below the neck. A deep sharply pointed hood of rich crimson red cloth with a tall peak pointing up and backwards and a bright pink glowing edge, a pale silver mask in its shadow with two narrow glowing pink eyes. The hood is closed all round and at the back.',
        weapon='Draw only one long curved assassin dagger that belongs with this outfit, on its own, standing perfectly vertical, point up, seen flat from the broad side, whole dagger in the picture. Wide pale silver curved blade with a glowing pink glass edge, small crimson guard, dark red grip. No hand.'),
    'hunter': dict(src='concept', name='Hunter',
        body='Redraw this outfit as an empty outfit without the helmet and without the leaf shoulder plates: the body only, from the collar down to the feet, front view, full figure. Same fitted green leather, leaf plates, gold edges and emerald glass inlays, brown trousers and green boots. The upper arms are covered by simple close-fitting green sleeves. ' + POSE + ' No head, no helmet, no neck, no shoulder plates, no cape, no skirt, no weapon.',
        head='Draw only the green and gold helmet mask of this hunter with its two large golden stag antlers, large, front view, exactly level, nothing below the neck. The antlers are thick, golden and wide, all of them inside the picture.',
        paul='Draw only one of the shoulder plates of this outfit, on its own, seen straight from the outside: a dome of overlapping green metal leaves with thick gold edges pointing down. A closed solid object, no arm in it, no strap.',
        weapon='Draw only a large elegant recurve longbow that belongs with this outfit, on its own, standing perfectly vertical, seen flat from the side, whole bow in the picture. Thick green and gold limbs shaped like antlers and leaves, emerald glass grip, both tips curl away. No string, no arrow, no hand.'),
    'mage': dict(src='concept', name='Mage',
        body='Redraw this outfit as an empty outfit without the hat and without the head: the body only, from the high collar down to the feet, front view, full figure, tall adult man proportions with long legs and broad shoulders. Same deep violet fitted coat with silver edges, big glowing violet crystal on the chest, big silver cuffs, indigo trousers and boots. Hands in dark indigo gloves. ' + POSE + ' No head, no hat, no neck, no cape, no skirt, no weapon.',
        head='Draw only the wizard hat of this mage with the dark face under it, large, front view, exactly level, nothing below the neck. Very tall pointed hat with a very wide round brim, deep violet with a silver band and a glowing violet crystal; under the brim a smooth dark indigo mask with two glowing violet eyes.',
        weapon='Draw only a long wizard staff that belongs with this outfit, on its own, standing perfectly vertical, seen flat from the side, whole staff in the picture. Straight dark indigo shaft with silver rings, at the top a big silver crescent holding a very large glowing violet crystal, a silver tip at the bottom. No hand.'),
    'priest': dict(src='concept', name='Priest',
        body='Redraw this outfit as an empty outfit without the mitre and without the head: the body only, from the collar down to the feet, front view, full figure, tall adult proportions. Same white and pale ice-blue fitted vestment with silver edges and glowing cyan glass, white trousers and boots, white gloves. Shoulders small, round and close-fitting. ' + POSE + ' No head, no hat, no neck, no cape, no skirt, no weapon.',
        head='Draw only the very tall split white mitre of this priest with the smooth silver mask under it, large, front view, exactly level, nothing below the neck. White mitre with thick silver edges and a big glowing cyan glass cross; calm silver mask with closed eyes.',
        weapon='Draw only a long holy staff that belongs with this outfit, on its own, standing perfectly vertical, seen flat from the front, whole staff in the picture. Straight white shaft with silver rings, at the top a big silver ring like the sun with short rays and a large glowing cyan glass disc in its middle, a silver tip at the bottom. No hand.'),
}


def main(c, rnd):
    s, d = SPEC[c], f'hero/fight3d/{c}/'; out = []
    def add(name, prompt, ref, size): out.append(dict(ep='bytedance/seedream/v5/pro/edit', input=dict(prompt=prompt + END, image_urls=[f'file:{d}{r}.png' for r in ref], image_size=dict(zip(('width', 'height'), size)), output_format='png'), out=d + name, note=f"{s['name']}, picture of the {name}", max=.08))
    if rnd == '1':
        for k in ('body', 'head', 'paul', 'weapon', 'hat', 'extra'):
            if k in s: add(k, s[k], [s['src']], (1200, 1600) if k in ('body', 'weapon') else (1280, 1280))
    else:
        for k, w in (('body', 'suit of armour' if c in ('knight', 'paladin') else 'headless outfit'), ('head', 'headpiece')):
            for v, t in (('back', 'seen exactly from behind'), ('left', 'seen exactly from its own left side, a pure side profile facing the right edge of the picture')):
                add(f'{k}-{v}', f'The same {w}, unchanged, same pose, same size and height in the picture, {t}. Every plate, colour and edge matches this picture.', [k], (1200, 1600) if k == 'body' else (1280, 1280))
    print(json.dumps(out))


main(*sys.argv[1:3])

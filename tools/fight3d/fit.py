"""Where each raw body's joints are, and how its stiff parts sit. Body numbers: its own height is 1. Part sizes and places: metres in the joint's own space (Y up along a limb, Z forward, X to its left)."""
import numpy as np
def split(P): Q = P.copy(); Q[:, 2] += np.where(P[:, 2] < -.02, .065, np.where(P[:, 2] > .02, -.02, 0)); return Q                   # the paladin's helmet came in two halves with the sun between them


def paul(k, **o): return dict(**{**dict(file='paul', bone='paul' + ('L' if k > 0 else 'R'), pivot=(0, .52, 0), size=.42, turn=[('y', 90 * k), ('z', 28 * k)], at=(.055 * k, .035, 0)), **o})
FIT = {
    'knight': dict(shoulderL=(.140, .885, .010), shoulderR=(-.140, .885, .010), elbowL=(.212, .735, .002), elbowR=(-.212, .735, .016), wristL=(.262, .612, -.028), wristR=(-.262, .612, .058), fistL=(.273, .562, -.042), fistR=(-.273, .564, .075),
        hip=(.066, .570, 0), knee=(.078, .305, 0), ankle=(.080, .075, -.018), armpit=.118, lean=.0, crotch=.545, fold=.03, rig=dict(shw=.250),
        parts=dict(head=dict(bone='head', pivot=(-.025, .15, .07), size=.60, turn=[('y', 180)], at=(0, .0, .0)),
            weapon=dict(bone='sword', pivot=(0, .168, 0), size=(1.95, 1.62, 1.7), turn=[('y', -90)]), paulL=paul(1), paulR=paul(-1))),
    'paladin': dict(shoulderL=(.150, .895, .008), shoulderR=(-.150, .895, .008), elbowL=(.246, .755, -.004), elbowR=(-.246, .755, .016), wristL=(.328, .635, -.034), wristR=(-.328, .635, .066), fistL=(.345, .580, -.043), fistR=(-.345, .580, .080),
        hip=(.075, .580, 0), knee=(.089, .330, .012), ankle=(.103, .080, .004), armpit=.128, crotch=.535, fold=.03, lean=0, reach=.12, rig=dict(shw=.275, tip=1.20),
        parts=dict(head=dict(bone='head', warp=split, pivot=(0, .13, .03), size=.66, at=(0, 0, 0)),
            weapon=dict(bone='sword', pivot=(0, .22, 0), size=1.50, turn=[('y', -90)]), paulL=paul(1, size=.40, pivot=(0, .45, 0)), paulR=paul(-1, size=.40, pivot=(0, .45, 0)))),
    'hunter': dict(shoulderL=(.135, .875, .004), shoulderR=(-.135, .875, 0), elbowL=(.212, .740, .024), elbowR=(-.212, .740, -.012), wristL=(.306, .605, .008), wristR=(-.306, .605, .036), fistL=(.325, .555, .009), fistR=(-.325, .555, .052),
        hip=(.066, .560, -.006), knee=(.087, .320, .004), ankle=(.107, .080, .002), armpit=.122, crotch=.495, fold=.03, lean=0, reach=.11, rig=dict(shw=.235, tip=.5, string=[[0, .69, -.19], [0, -.69, -.19]], aim=[0, .02, .15], light=[1.6, 1.9, 1.0], arrow=[1.0, 4.2, 1.4]),
        parts=dict(head=dict(bone='head', pivot=(0, .13, .06), size=.60, turn=[('y', 180)], at=(0, 0, 0)),
            weapon=dict(bone='handL', pivot=(-.04, .5, 0), size=1.45, turn=[('y', 90)]), paulL=paul(1, size=.32, pivot=(0, .5, 0)), paulR=paul(-1, size=.32, pivot=(0, .5, 0)))),
    'mage': dict(shoulderL=(.126, .872, .002), shoulderR=(-.126, .872, 0), elbowL=(.210, .738, .034), elbowR=(-.210, .738, -.008), wristL=(.276, .600, .030), wristR=(-.276, .600, .022), fistL=(.295, .552, .028), fistR=(-.295, .552, .032),
        hip=(.056, .565, -.006), knee=(.076, .318, .010), ankle=(.101, .078, .020), armpit=.112, crotch=.505, fold=.03, lean=0, reach=.12, rig=dict(shw=.225, tip=.72),
        parts=dict(head=dict(bone='head', pivot=(.02, .07, 0), size=.72, turn=[('y', 198)]), weapon=dict(bone='sword', pivot=(0, .60, 0), size=1.85))),
    'priest': dict(shoulderL=(.120, .885, .002), shoulderR=(-.120, .885, .002), elbowL=(.200, .752, .022), elbowR=(-.200, .752, .022), wristL=(.277, .648, .021), wristR=(-.277, .648, .021), fistL=(.294, .603, .021), fistR=(-.294, .603, .021),
        hip=(.050, .590, -.010), knee=(.056, .335, .004), ankle=(.059, .078, .017), armpit=.104, crotch=.548, fold=.03, lean=0, reach=.10, rig=dict(shw=.225, tip=.72),
        parts=dict(head=dict(bone='head', pivot=(.06, .17, .04), size=.66, turn=[('y', 195)], keep=lambda g, t: (g[:, 1] > .11) | (np.hypot(g[:, 0] - .07, g[:, 2] - .03) < .15)), weapon=dict(bone='sword', pivot=(0, .60, 0), size=1.85))),
    'rogue': dict(shoulderL=(.126, .888, .004), shoulderR=(-.126, .888, .004), elbowL=(.202, .765, .011), elbowR=(-.202, .765, .011), wristL=(.270, .655, -.020), wristR=(-.270, .655, -.020), fistL=(.294, .602, -.026), fistR=(-.294, .602, -.026),
        hip=(.060, .590, .002), knee=(.067, .350, .018), ankle=(.077, .078, .038), armpit=.106, crotch=.555, fold=.03, lean=0, reach=.10, rig=dict(shw=.230, tip=.84, off=.82),
        parts=dict(head=dict(bone='head', pivot=(0, .24, .06), size=.58, turn=[('y', 180)]), weapon=dict(bone='sword', pivot=(.01, .18, 0), size=(1.15, 1.02, 1.2), turn=[('y', -90)]), weapon2=dict(file='weapon', bone='handL', pivot=(.01, .18, 0), size=(1.15, 1.02, 1.2), turn=[('y', -90)]))),
}

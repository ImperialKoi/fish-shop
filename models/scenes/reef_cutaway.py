"""The cover illustration: one living reef tank, cut open, with every machine the shop sells parts for in its real place.
A sumpless reef: canister filter and UV clarifier under the tank, hang-on skimmer at the side, dosing station on the shelf.
Furniture and glass stay in the drawn finish, so colour belongs only to living things and to parts you can buy."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE, '..', 'lib'), os.path.join(HERE, '..', 'assemblies')]
os.environ['RFM_LOD'] = os.environ.get('RFM_LOD', '0.5')
import importlib, rfm
from reef import *

MATERIALS.update({
    'wood': dict(color='#D9CDB8', rough=.8), 'water': dict(color='#9FD3E6', rough=.05, kind='clear', alpha=.13), 'water-top': dict(color='#BFE6F2', rough=.05, kind='clear', alpha=.34), 'tank-glass': dict(color='#D9EEF0', rough=.05, kind='clear', alpha=.07),
    'reflector': dict(color='#D5DADC', rough=.3, metal=1), 'halide': dict(color='#E9F2FF', rough=.2, kind='glow'),
})
CW, CD, CH, T = 960, 470, 740, 18                       # cabinet
GW, GD, GH, G = 900, 440, 500, 10; ZT = CH+8            # tank, and the height it stands at
Z0 = ZT+G; WL = Z0+GH-52                                # inside floor and waterline
rng = np.random.default_rng(5)

def hatch(x0, x1, z0, z1, y, gap=9):
    """45-degree section lines: the draughtsman's sign for 'cut here'."""
    s = Shape(); w, h = x1-x0, z1-z0
    for c in np.arange(gap/2, w+h, gap): a = (x0+min(c, w), z0+max(0, c-w)); b = (x0+max(0, c-h), z0+min(c, h)); s.line([(a[0], y, a[1]), (b[0], y, b[1])], fine=True)
    return s

def cabinet():
    P = lambda w, d, h, x, y, z: box(w, d, h, 'wood', r=.8).move(x, y, z)
    s = P(T, CD, CH, -CW/2+T/2, 0, 0) + P(T, CD, CH, CW/2-T/2, 0, 0) + P(CW-2*T, CD, T, 0, 0, 50) + P(CW-2*T, CD, T, 0, 0, CH-T) + P(CW-2*T, 8, CH-50-2*T, 0, CD/2-4, 50+T)
    s += P(400, CD-60, 14, CW/2-T-200, 22, 372) + P(12, CD-60, CH-2*T-50, CW/2-T-394, 22, 50+T)
    f = -CD/2-.3
    s += hatch(-CW/2, -CW/2+T, 0, CH, f) + hatch(CW/2-T, CW/2, 0, CH, f) + hatch(-CW/2+T, CW/2-T, 50, 50+T, f) + hatch(-CW/2+T, CW/2-T, CH-T, CH, f) + hatch(CW/2-T-400, CW/2-T, 372, 386, 22-(CD-60)/2-.3)
    return s + P(CW-2*T-40, 14, 46, 0, -CD/2+70, 2)

def tank():
    O = polygon([(-GW/2, -GD/2), (GW/2, -GD/2), (GW/2, GD/2), (-GW/2, GD/2)]); s = wrap(O, [(0, ZT), (0, ZT+GH), (G, ZT+GH), (G, Z0), (G+1, Z0)], 'tank-glass', r=0, cap0=True)
    s.f.append(tuple(range(len(s.v)-4, len(s.v)))); s.m.append('tank-glass'); return s

def mat_(): return box(GW+14, GD+14, 8, 'abs-black', r=.6).move(z=CH)

def water():
    w, d = GW-2*G-1.5, GD-2*G-1.5; n = 44; x = np.linspace(-w/2, w/2, n); top = lambda a, b: WL + 2.6*np.sin(a*.021+.6) + 1.5*np.sin(a*.047+b*.02)
    s = Shape(); m = 12; y = np.linspace(-d/2, d/2, m); V = [(a, b, top(a, b)) for a in x for b in y]; s.add(V, [(i*m+j, (i+1)*m+j, (i+1)*m+j+1, i*m+j+1) for i in range(n-1) for j in range(m-1)], 'water-top')
    for b, fl in ((-d/2, False), (d/2, True)):
        V = [(a, b, Z0+1) for a in x] + [(a, b, top(a, b)) for a in x]; s.add(V, [((i, i+1, n+i+1, n+i) if not fl else (i, n+i, n+i+1, i+1)) for i in range(n-1)], 'water'); s.line(V[n:])
    for a, fl in ((-w/2, True), (w/2, False)):
        V = [(a, b, Z0+1) for b in y] + [(a, b, top(a, b)) for b in y]; s.add(V, [((i, i+1, m+i+1, m+i) if not fl else (i, m+i, m+i+1, i+1)) for i in range(m-1)], 'water'); s.line(V[m:])
    return s

def pendant(up=250):
    """Metal-halide pendant with a double-ended HQI lamp: the shop's own-brand bulbs. `up` is how far the cords run."""
    z = 1408; ring = lambda i, h, r: flat(rounded_rect(330-2*i, 215-2*i, r, 4), z+h)      # the shade narrows by more than its corner radius, so each level gets its own corners
    s = loft([ring(0, 0, 16), ring(0, 6, 16), ring(44, 72, 12), ring(48, 76, 11), ring(58, 78, 9)], 'abs-black', cap1=True, ink=(0, 1, 2)) + loft([ring(54, 64, 9), ring(9, 7, 14), ring(4, 0, 15)], 'reflector', cap0=True)
    s += box(170, 90, 26, 'abs-black', r=2).move(z=z+77); lamp = lathe([(0, -46), (5, -46), (9, -30), (9, 30), (5, 46), (0, 46)], 'halide', r=[0, 2, 4, 4, 2, 0], n=20).rot('Y', 90) + box(18, 12, 12, 'ceramic', r=1).move(-60, 0, -6) + box(18, 12, 12, 'ceramic', r=1).move(60, 0, -6)
    s += lamp.move(z=z+22)
    for x in (-120, 120): s += tube([(x, 0, z+74), (x*(1-.45*up/250) if up <= 250 else x*.72, 0, z+up)], .9, 'steel', m=6)
    return s + tube(smooth_path([(20, 30, z+100), (34, 34, z+150), (8, 20, z+250)], 8) if up <= 250 else [(20, 30, z+100), (20, 30, z+up)], 3, 'rubber', m=8)

def heater():
    s = lathe(dome(11, 0, n=5) + [(11, 210)], 'reflector', r=0, n=24) + lathe([(11, 208), (15, 210), (15, 246), (9, 256), (0, 257)], 'abs-black', r=1.5, n=24)
    s += tube(smooth_path([(0, 0, 255), (4, 8, 290), (10, 26, 330), (14, 60, 330), (16, 74, 240)], 7), 2.6, 'rubber', m=8)
    for z in (60, 170): s += lathe([(15, -5), (17, -5), (17, 5), (15, 5)], 'rubber', r=.5, closed=True, n=24).move(z=z) + lathe([(3, 0), (3, 12), (14, 20), (15, 21), (0, 21)], 'rubber', r=.5, n=18).rot('X', -90).move(0, 14, z)
    return s

def ph_controller():
    s = box(118, 34, 74, 'abs-light', r=2.5, corner=None) + box(70, 1.4, 30, 'lcd', r=.4).move(-14, -17.4, 34); s += text('8.2', 22, 'print-white', .8).rot('X', 90).move(-14, -18.6, 49)
    for i, m in enumerate(('button-blue', 'abs-grey', 'abs-grey')): s += lathe([(0, 0), (5, 0), (5, 2.6), (0, 3)], m, r=.8, n=18).rot('X', 90).move(38, -17, 56-i*15)
    return s + tube(smooth_path([(50, 0, 70), (56, 8, 120), (58, 40, 210), (56, 62, 330)], 8), 2, 'rubber', m=7)

def feeder():
    s = lathe([(0, -34), (33, -34), (33, 20), (0, 20)], 'abs-light', r=3, n=36).rot('X', 90) + lathe([(0, 20), (31, 20), (31, 34), (0, 35)], 'lcd', r=3, n=36).rot('X', 90)
    return s.move(z=40) + box(30, 74, 8, 'abs-grey', r=1.5).move(z=2) + box(26, 12, 60, 'abs-grey', r=1.5).move(0, 34, -50)

def float_valve():
    s = box(22, 8, 74, 'acrylic', r=.8).move(0, 0, -40) + tube([(0, 6, 10), (0, 6, -26)], 4.5, 'print-white', m=12) + lathe([(0, -20), (13, -17), (15, 0), (13, 17), (0, 20)], 'print-white', r=5, n=24).move(34, 6, -52)
    return s + tube([(0, 6, -26), (12, 6, -40), (34, 6, -40)], 1.6, 'steel', m=8)

def rocks():
    f = Z0+30; L = [(-250, 40, f+30, 130, 110, 80), (-190, 50, f+130, 95, 85, 80), (-215, 40, f+205, 80, 72, 46), (-95, 60, f+70, 90, 85, 70), (-20, 80, f+140, 80, 60, 40), (70, 75, f+150, 70, 55, 34), (165, 60, f+95, 85, 78, 70), (240, 45, f+28, 125, 105, 62), (120, -40, f+12, 80, 62, 40)]
    return live_rock(L, seed=21, voxel=5.2, rough=10, holes=[(28, 30, f+58, 74, 140, 52)], keep=.62, floor=Z0+26, caves=34)

CX, CY, CZ = -275, -20, 68                              # canister, on the cabinet floor
UX, UZ = -218, 612                                      # clarifier, on the back wall above it, barbs to the front
SX, SY = 322, 112; SZ = WL+112-420                      # skimmer hangs inside the tank, cup above the water
KX, KY, KZ = 196, -112, 386                             # dosing pump on the shelf, tubes hanging clear of the edge
XIN, XOUT, XHOLD = -196, 24, 128                        # where the tubes come over the back rim

def hoses():
    """Green tubing: tank to filter, filter to clarifier, clarifier to spray bar."""
    k = 7; r = 9; back = CD/2+16; s = Shape(); tl, tr = CX-35, CX+35; ty, tz = CY-71, CZ+424; by = CD/2-8-50-124; b1, b2 = UX-235+27, UX-235+403; up = lambda x: [(x, back+3, 780), (x, back+4, 1000), (x, back+2, ZT+GH-40), (x, back-6, ZT+GH+24)]
    q = [[(tl, ty, tz), (tl-2, ty-9, tz+46), (tl-44, ty+14, tz+104), (b1-2, by-66, UZ+20), (b1, by-26, UZ+4), (b1, by+6, UZ)],
         [(b2, by+6, UZ), (b2, by-28, UZ+4), (b2+6, by-34, UZ+44), (b2+30, by+50, UZ+86), (XOUT-6, back-22, 712)] + up(XOUT),
         [(tr, ty, tz), (tr+2, ty-9, tz+48), (tr+14, ty+16, tz+116), (XIN-6, 40, 662), (XIN-4, back-40, 704)] + up(XIN)]
    for p in q: s += tube(smooth_path(p, k), r, 'hose-green', m=10, caps=False)
    return s

def dosing():
    """Pump on the shelf, two reservoirs below, coloured lines up to the holder on the rim."""
    ids = ['case', 'front-panel', 'pump-head-1', 'pump-head-3', 'head-base', 'rollers', 'tube-loop', 'head-cap']; s = proxy('dosing_mcd3', ids, at=(KX, KY, KZ), ratio=.42, smallest=10); import dosing_mcd3 as M
    box_ = light(sum((f() for f in (M.reservoir, M.reservoir_lid, M.reservoir_barb)), Shape()).move(-M.RX, -M.RY, 0), .6, 20); rx = (166, 316); s += box_.move(rx[0], -30, 68) + box_.move(rx[1], -30, 68)
    hz = ZT+GH-36; s += light(M.tube_holder().move(188, 10, 0), .5, 12).rot('Z', 180).move(XHOLD, GD/2-20, hz)
    y = KY + M.F - 7; z = KZ + M.HZ + 3 - 41; h = [KX+q for q in M.HX]; back = CD/2+8
    for i, (c, x0) in enumerate((('tube-blue', rx[0]), ('tube-lime', rx[1]))):
        bx, by, bz = x0+.29*128, -30+.21*128, 68+177+24; s += tube(smooth_path([(bx, by, bz-3), (bx, by, bz+16), (bx-6, by-70, bz+44), (h[i+1]-12, y+2, 322), (h[i+1]-9, y, z-12), (h[i+1]-8.75, y, z+3)], 6), 2.6, c, m=7)
        s += tube(smooth_path([(h[i+1]+8.75, y, z+3), (h[i+1]+9, y-2, z-10), (h[i+1]+20, y-14, z-6), (h[i+1]+30, y-10, z+50), (h[i+1]+22, y+30, 500), (XHOLD+90+i*20, 60, 640), (XHOLD+60+i*20, back-30, 704), (XHOLD+10+i*24, back+6, 790), (XHOLD-8+i*24, back+8, hz-40), (XHOLD-8+i*24, GD/2+9, hz+6)], 6), 2.6, c, m=7)
    return s

def inlet_outlet():
    k = 'abs-black'; zt = ZT+GH; back = GD/2; s = Shape()
    for x, down in ((XIN, True), (XOUT, False)):   # hooks over the rim
        s += tube(np.vstack([[(x, back+10, zt+18)], arc((x, back-14, zt+22), 24, 0, 180, 12, 'YZ')]), 8, k, m=14) + lathe([(10.5, -10), (12, -8), (12, 8), (10.5, 10)], k, r=1, n=24).move(x, back+10, zt+20)
        if down: s += tube([(x, back-38, zt+22), (x, back-38, Z0+170)], 7.5, k, m=14) + lathe([(8, 0), (14, -10), (15, -62), (10, -74), (0, -76)], k, r=[0, 3, 5, 3, 0], n=28).move(x, back-38, Z0+172)
        else: s += tube([(x, back-38, zt+22), (x, back-38, WL-22), (x+26, back-40, WL-34), (x+300, back-40, WL-34)], 7, k, m=14)
    for a in np.arange(12)/12*TAU: s.line([(XIN+15.3*math.cos(a), back-38+15.3*math.sin(a), Z0+158), (XIN+15.3*math.cos(a), back-38+15.3*math.sin(a), Z0+114)], fine=True)
    for i in range(11): s += lathe([(0, 0), (2.2, 0), (0, .8)], 'print-white', r=0, n=8, lines=False).rot('X', 90).move(70+i*23, back-47, WL-34)
    return s

A = Assembly('reef-cutaway', 'The whole system, cut open', camera=dict(turn=24, tilt=12))
soft = lambda V, a: np.maximum(a, .70)      # coarse copies carry only a light shadow
def light(s, ratio, smallest=9):
    """Make a copy fit for the scene: fewer triangles, and no line work smaller than a fingertip."""
    s = thin(s, ratio); s.fine = []; s.lines = [l for l in s.lines if np.linalg.norm(l.max(0)-l.min(0)) > smallest]; return s
def proxy(module, ids, pose=lambda s: s, at=(0, 0, 0), ratio=.6, smallest=9):
    """A light copy of a full machine: outside parts only, one node."""
    rfm.ONLY[:] = ids; sys.modules.pop(module, None); m = importlib.import_module(module); rfm.ONLY[:] = []; return pose(light(sum((p['shape'] for p in m.A.parts), Shape()), ratio, smallest)).move(*at)

def build():
    A.part('cabinet', cabinet(), 'Cabinet', finish='drawn', role='scenery', depth='open'); A.part('mat', mat_(), 'Levelling mat', finish='drawn', role='scenery', depth='open')
    sand = sand_bed(GW-2*G-2, GD-2*G-2, 40).move(z=Z0+1); rk = rocks(); A.part('sand', sand, 'Sand bed', role='life'); A.part('rock', rk, 'Live rock', role='life')
    def on(x, y):
        for k in range(40):      # step back toward the rock until the plumb line lands on it
            try: return drop(rk, x, y)
            except ValueError: y += 4 if y < 30 else -4
        raise ValueError(f'no rock near {x}')
    f0 = Z0+30
    def wall(x, z):      # step up and down until the level line lands on rock
        for k in range(20):
            for q in (z+k*4, z-k*4):
                try: return face(rk, x, q)
                except ValueError: pass
        raise ValueError(f'no rock wall near {x}, {z}')
    ons = lambda x, y: (np.array([x, y, drop(sand, x, y)[0][2]]), (0, 0, 1))
    grow = [('table', table_acropora(88), 'Table acropora', on(-215, 30), .15, 10), ('stag-blue', acropora(100), 'Staghorn acropora', on(168, 60), .3, 0), ('stag-green', acropora(74, 'acro-green', 'acro-green-tip', 11, 6), 'Green acropora', on(-78, 50), .4, 40),
            ('plates', plate_coral(66), 'Montipora plates', on(-292, -30), .8, 200), ('plates-green', plate_coral(46, 'monti-green', 'monti-green-rim', 12), 'Green montipora', on(98, 62), .3, 60), ('brain', brain_coral(46), 'Brain coral', ons(-345, -138), 0, 0),
            ('zoas', zoanthids(20, 40), 'Zoanthids', on(128, -52), .9, 0), ('torch', torch_coral(4, L=26).scale(.86), 'Torch coral', on(-150, -28), .8, 20), ('anemone', anemone(27, 56, 50), 'Bubble-tip anemone', on(285, 0), .55, 0),
            ('fan', sea_fan(150), 'Sea fan', on(20, 92), .1, 8), ('clam', giant_clam(74), 'Giant clam', ons(-20, -128), 0, 24), ('zoas-2', zoanthids(9, 24, 14, 7.5), 'Zoanthids', on(-215, -48), .95, 0),
            ('stag-plum', acropora(74, 'acro-plum', 'acro-plum-tip', 23, 6), 'Plum acropora', on(228, 6), .35, 70), ('stag-blue-2', acropora(64, 'acro-blue', 'acro-blue-tip', 31, 6, r=4.4), 'Staghorn acropora', on(-285, 62), .4, 20), ('shrooms', mushrooms(8, 34, 13, 14), 'Mushroom corals', on(-118, -48), .95, 0),
            ('brain-2', brain_coral(34, 'brain-red', 7, 8.5), 'Red brain coral', on(205, -38), .8, 0), ('torch-2', torch_coral(3, 16, 22, 'torch', 'torch-tip').scale(.8), 'Torch coral', on(38, 40), .3, 60), ('table-2', table_acropora(52, 'acro-green', 'acro-green-tip', 17, 60), 'Green table acropora', on(-130, 62), .2, 0), ('zoas-3', zoanthids(12, 30, 24, 7), 'Zoanthids', ons(110, -150), 0, 0),
            ('leather', leather_coral(50, 56), 'Toadstool leather coral', on(306, 72), .25, 0), ('gorgonian', sea_fan(165, 33, 'gorgon'), 'Red gorgonian', on(-322, 66), .1, 14), ('nest', acropora(66, 'nest', 'nest-tip', 41, 9, .95, 3.4), "Bird's nest coral", on(86, 18), .35, 0), ('stag-teal', acropora(112, 'acro-green', 'acro-green-tip', 57, 7), 'Green staghorn acropora', on(214, 92), .2, 0),
            ('torch-gold', torch_coral(3, 44, 27, 'torch-gold', 'torch-gold-tip').scale(.85), 'Gold torch coral', wall(-62, f0+92), .55, 0), ('bubble', bubble_coral(26), 'Bubble coral', wall(150, f0+96), .6, 0), ('chalice', chalice(44), 'Chalice coral', wall(-262, f0+96), .92, 0), ('chalice-2', chalice(36, 71, 13), 'Chalice coral', wall(255, f0+66), .92, 40),
            ('zoas-4', zoanthids(16, 34, 61, 7.5), 'Zoanthids', wall(-196, f0+42), .95, 0), ('shrooms-2', mushrooms(7, 28, 47, 12, 'chalice', 'chalice-rim'), 'Mushroom corals', wall(-34, f0+168), .95, 0), ('plates-2', plate_coral(48, 'monti', 'monti-rim', 15), 'Montipora plates', wall(-128, f0+168), .45, 190), ('plates-3', plate_coral(40, 'monti-green', 'monti-green-rim', 29), 'Green montipora', wall(212, f0+118), .5, 150)]
    for id, s, label, (p, n), lean, turn in grow: A.part(id, stand(s, p, n, lean, {'shrooms': -1.5, 'shrooms-2': -1.5, 'zoas': 2, 'zoas-2': 2, 'zoas-3': 2, 'zoas-4': 2, 'chalice': 2, 'chalice-2': 2}.get(id, 5), turn), label, role='life')
    f = Z0
    A.part('clown-1', clownfish(58).rot('Y', -8).rot('Z', 150).move(236, -62, f+228), 'Clownfish', role='fish'); A.part('clown-2', clownfish(48).rot('Y', 10).rot('Z', 20).move(330, -50, f+196), 'Clownfish', role='fish'); A.part('tang', yellow_tang(112).rot('Y', -5).rot('Z', 12).move(-20, -60, f+318), 'Yellow tang', role='fish'); A.part('regal', regal_tang(98).rot('Y', 4).rot('Z', 186).move(-262, -96, f+352), 'Regal tang', role='fish'); A.part('gramma', royal_gramma(46).rot('Z', 164).move(34, -72, f+70), 'Royal gramma', role='fish')
    for i, (x, y, z, a) in enumerate(((40, -30, 372, 8), (92, 12, 396, 14), (70, -64, 346, 4), (134, -16, 368, 12), (128, 36, 410, 6))): A.part(f'chromis-{i+1}', chromis(40).rot('Z', a).move(x, y, f+z-12), 'Green chromis', role='fish')
    A.part('light', pendant(), 'Metal halide pendant', category='lighting', role='machine'); A.part('heater', heater().move(-404, GD/2-G-34, Z0+92), 'Titanium heater', category='heating', anchor=(-404, GD/2-G-34, Z0+180), role='machine')
    A.part('ph-controller', ph_controller().move(134, CD/2-28, 566), 'pH controller', category='water-controllers', role='machine', anchor=(134, CD/2-46, 600)); A.part('feeder', feeder().rot('Z', 180).move(-84, -GD/2+30, ZT+GH+2), 'Automatic feeder', category='feeders', role='machine'); A.part('float-valve', float_valve().move(196, -GD/2+16, ZT+GH), 'Float valve', category='water-controllers', role='machine')
    A.part('canister-hw303b', proxy('canister_hw303b', ['valve-block', 'primer', 'pump-head', 'latch-front', 'latch-right', 'latch-left', 'bucket'], at=(CX, CY, CZ), ratio=.5), 'Canister filter', opens='canister-hw303b', category='filtration', role='machine', depth=soft)
    # the clamps turn freely on the tube, so on the back wall the feet face back and the barbs still face front
    AXH = 50; uv = proxy('uv_h36', ['housing', 'barb-in', 'barb-out', 'end-cap'], pose=lambda s: s.move(z=-AXH), ratio=.42) + proxy('uv_h36', ['clamp-1', 'clamp-2'], pose=lambda s: s.move(z=-AXH).rot('X', 90), ratio=.5)
    A.part('uv-h36', uv.move(UX, CD/2-8-AXH, UZ), 'UV clarifier', opens='uv-h36', anchor=(UX+40, CD/2-60, UZ), category='uv-sterilizers', role='machine', depth=soft)
    A.part('skimmer-rdc250', proxy('skimmer_rdc250', ['lid', 'cup', 'collar', 'body', 'air-column', 'base-plate', 'stand', 'venturi', 'volute', 'pump-block'], at=(SX, SY, SZ), ratio=.5, smallest=14), 'Protein skimmer', opens='skimmer-rdc250', category='protein-skimmers', role='machine', depth=soft)
    A.part('wavemaker-jvp102', proxy('wavemaker_jvp102', ['front-cage', 'rotor', 'motor-body', 'mount'], pose=lambda s: s.rot('Z', 180), at=(-GW/2+G+99, -86, Z0+318), ratio=.6, smallest=12), 'Wavemaker', opens='wavemaker-jvp102', category='pumps-wavemakers', role='machine', depth=soft)
    A.part('dosing-mcd3', dosing(), 'Dosing station', opens='dosing-mcd3', anchor=(KX+60, KY-40, KZ+62), category='dosing-pumps', role='machine', depth=soft)
    A.part('hoses', hoses(), 'Hose', category='plumbing', anchor=(CX+36, CY-78, CZ+480), role='machine'); A.part('inlet-outlet', inlet_outlet(), 'Inlet tube and spray bar', category='plumbing', anchor=(XOUT, GD/2+4, ZT+GH+40), role='machine')
    A.part('tank', tank(), 'Glass tank', role='scenery', depth='open'); A.part('water', water(), 'Water', role='scenery', depth='open')
if __name__ == '__main__': reset(); build(); run(A)

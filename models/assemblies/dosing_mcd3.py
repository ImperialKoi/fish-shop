"""Marine Color MCD-3-M three-channel dosing pump, set up as a station: reservoir, tube holder, coloured tubing.
Panel faces -Y. Positions on the panel come from a photo squared up to its 220 x 60 mm frame. Sizes in data/dims/dosing-mcd3.json."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'))
from rfm import *

D = dims('dosing-mcd3'); K = 'abs-black'; W, H, DP = D.case_w, D.case_h, D.case_d; F = -DP/2     # F: front of the case
px = lambda x: x-W/2; pz = lambda y: H-y                                        # panel photo coordinates to model
face = lambda s, x, z, y: s.rot('X', 90).move(x, y, z)                           # something drawn flat, stood up to face the viewer
HX = [px(D.head_1), px(D.head_2), px(D.head_3)]; HZ = pz(D.head_y)

def case():
    s = wrap(rounded_rect(W, H, 5, 4), [(3, -DP/2), (0, -DP/2), (0, DP/2-1.5), (2.5, DP/2), (6, DP/2)], K, r=[0, 1, 1.2, .6, 0], seg=2, cap1=True).rot('X', -90).mirror('Y').move(0, 0, H/2)
    s = wrap(rounded_rect(W, H, 5, 4), [(3.2, F+1), (3.2, F), (0, F), (0, DP/2-2), (2.5, DP/2)], K, r=[0, .5, .9, 1.2, 0], seg=2, cap1=True).rot('X', -90).move(0, 0, H/2)
    s = s + plate(rounded_rect(W-6.2, H-6.2, 3, 3), [], 0, 1, 'slot', bevel=0, lines=False).rot('X', 90).move(0, F+5, H/2)
    for x in (-W/2+18, W/2-18):
        for y in (-DP/2+20, DP/2-20): s += lathe([(0, -3), (7, -3), (7.6, 0), (0, 0)], 'rubber', r=[0, .8, 0, 0], n=20).move(x, y, 0)
    return s.move(z=3)

def front_panel():
    y = F; s = face(plate(rounded_rect(D.panel_w, D.panel_h, 1.5, 2), [circle(13.9, 36, x, HZ-(H-D.panel_h)/2-D.panel_h/2-.05) for x in HX], 0, 2, 'panel-cyan', bevel=.3, seg=1), 0, H/2+.9, y+.2)
    s += face(plate(rounded_rect(66, 18, 1, 2), [], 0, 1, K, bevel=.3, seg=1), px(44.7), pz(23.3), y-1.7) + face(plate(rounded_rect(62.9, 14.5, .6, 2), [], 0, .5, 'lcd', bevel=.1, seg=1), px(44.7), pz(23.3), y-2.6)
    keys = [('ENTER', 13.8, 14.2, 'key-yellow', 3.1), ('ESC', 28.9, 13.8, 'key-yellow', 3.4), ('UP', 42.4, 10.6, 'key-green', 2.7), ('LEFT', 54.2, 10.6, 'key-green', 2.7), ('RIGHT', 66.1, 10.6, 'key-green', 2.7), ('DOWN', 77.9, 10.4, 'key-green', 2.7)]
    for t, x, w, m, sz in keys:
        s += face(plate(rounded_rect(w, 10.8, .9, 2), [], 0, .8, m, bevel=.2, seg=1), px(x), pz(41.2), y-1.6) + face(text(t, sz, 'print-dark', .2), px(x), pz(41.2 if m == 'key-yellow' else 38.9), y-2.5)
        if m == 'key-green':
            a = {'UP': 90, 'LEFT': 180, 'RIGHT': 0, 'DOWN': 270}[t]; tri = np.array([(1.5, 0), (-1.1, 1.3), (-1.1, -1.3)]); c, q = math.cos(math.radians(a)), math.sin(math.radians(a)); s += face(plate(tri @ np.array([[c, q], [-q, c]]), [], 0, .2, 'print-dark', bevel=0, lines=False), px(x), pz(43.4), y-2.5)
    for i, x in enumerate(HX): s += face(text(f'PUMP{i+1}', 4, 'print-white', .3), x, pz(8.6), y-1.9)
    return s.move(z=3)

# ---- one peristaltic head, built around its own axis: mounting face at y=0, cap toward the viewer
def octagon(w, c): h = w/2; return polygon([(-h+c, -h), (h-c, -h), (h, -h+c), (h, h-c), (h-c, h), (-h+c, h), (-h, h-c), (-h, -h+c)])
def head_base(m=K):
    s = face(plate(octagon(D.plate_w, 10.5), [circle(3, 16), *(circle(1.6, 12, sx*14.6, sz*10.5) for sx in (-1, 1) for sz in (-1, 1))], 0, 2.4, m, bevel=.4), 0, 0, 0)
    s += face(lathe([(12.6, 2.2), (15, 2.2), (15, 8.4), (12.6, 8.4)], m, r=.4, closed=True, n=44), 0, 0, 0)
    for sx in (-1, 1): s += box(7.4, 7.6, 10, m, r=.7).move(sx*8.75, -5.6, -21.5) + (face(box(3.4, 6, 6, m, r=.6), sx*16.6, 4, 0) + face(box(7, 2.6, 6, m, r=.6), sx*8, 15.8, 0)).finelines()
    return s
def rollers():
    s = Shape(); q = 4.5
    for a in (90, 210, 330): s += face(lathe([(0, 2.8), (q, 2.8), (q, 11.8), (0, 11.8)], 'pump-white', r=[0, .5, .5, 0], n=26), q*1.155*math.cos(math.radians(a)), q*1.155*math.sin(math.radians(a)), 0)
    return s
def tube_loop():
    r = 11.4; y = -7; a = np.radians(np.linspace(215, -35, 22)); P = [(-8.75, y, -30), (-8.75, y, -17)] + [(r*math.cos(t), y, r*math.sin(t)) for t in a] + [(8.75, y, -17), (8.75, y, -30)]
    s = tube(resample3(P, 44), D.tube_od/2, 'silicone', m=12, wall=(D.tube_od-D.tube_id)/2)
    for x in (-8.75, 8.75): s += lathe([(.9, 0), (1.7, 0), (2.3, 3), (1.6, 3.4), (2.3, 7), (4.4, 7.4), (4.4, 9.2), (1.7, 9.6), (1.7, 13), (.9, 13)], K, r=.2, closed=True, n=20).move(x, y, -41)
    return s
def resample3(P, n):
    P = np.array(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; u = np.linspace(0, d[-1], n); return np.c_[[np.interp(u, d, P[:, k]) for k in range(3)]].T
def head_cap(m=K):
    r = D.cap_d/2; s = face(lathe([(2.5, 15.2), (r-2.4, 15.2), (r, 12.6), (r, 5.4), (r-1.6, 5.4), (r-1.6, 12), (r-3.4, 13.6), (2.5, 13.6)][::-1], m, r=[.2, 1.4, .6, .3, .5, 1.6, 2, .5], closed=True, n=48), 0, 0, 0)
    for a in (28, 152, 270): s += face(box(4.6, 3, 3.4, m, r=.4, z=5.8).move(r+.8, 0, 0).rot('Z', a), 0, 0, 0)
    return s
def motor():
    r = D.motor_d/2; L = D.motor_l; s = lathe([(0, 0), (r-1.5, 0), (r, 1.5), (r, L-3), (r-1.4, L-1), (0, L-1)], 'steel', r=[0, .6, .8, .8, .6, 0], n=44) + lathe([(0, L-1), (r-3, L-1), (r-3, L+1), (0, L+1)], K, r=.4, n=36) + lathe([(0, -9), (1.15, -9), (1.15, 0), (0, 0)], 'steel', r=.2, n=12) + lathe([(0, -2.4), (4.6, -2.4), (4.6, 0), (0, 0)], 'steel', r=.4, n=24)
    for a in (20, 70, 200, 250): s += slot_strip(lambda t, x, a=a: (np.array([r*math.cos(math.radians(a)+x/r), r*math.sin(math.radians(a)+x/r), 11+13*t]), np.array([math.cos(math.radians(a)+x/r), math.sin(math.radians(a)+x/r), 0])), 0, 1, 4.6)
    for x in (-6, 6): s += box(3, .8, 5, 'brass', r=.2).move(x, 0, L+1)
    return s.rot('X', -90).move(0, 3.4, 0)
def whole_head(m=K): return head_base(m) + rollers() + tube_loop() + head_cap(m)

# ---- reservoir and holder
RX, RY = 206, 8
def reservoir():
    w, h, t = D.box_w, D.box_h, 3; sq = lambda q, z: flat(rounded_rect(q, q, .4, 1), z)
    s = wrap(rounded_rect(w, w, .5, 1), [(0, 0), (0, h-t), (t, h-t), (t, t), (t+.5, t)], 'acrylic', r=0, cap0=True, lines=False); s.f.append(tuple(range(len(s.v)-8, len(s.v)))); s.m.append('acrylic')
    c = w/2; [s.line([(sx*c, sy*c, 0), (sx*c, sy*c, h-t)]) for sx in (-1, 1) for sy in (-1, 1)]; o = np.array([(-c, -c), (c, -c), (c, c), (-c, c)]); s.line(flat(o, 0), closed=True); s.line(flat(o*(1-t/c), t), closed=True, fine=True)
    s += plate(o, [circle(D.disc_d/2-4, 48), circle(5.2, 20, .29*w, .21*w)], h-t, h, 'acrylic', bevel=0)
    for i in range(1, 31):                                                       # engraved scale, a mark every 5 mm
        z = t+5*i; s.line([(-c+8, -c-.15, z), (-c+(26 if i % 10 == 0 else 18 if i % 2 == 0 else 13), -c-.15, z)], fine=i % 10 != 0)
    for i in (1, 2, 3): s += text(f'{i*750} ml', 6, 'print-dark', .2, align='LEFT').rot('X', 90).move(-c+30, -c-.25, t+50*i)
    q = w/2-t-.6; s += wrap(rounded_rect(2*q, 2*q, .4, 1), [(0, t+.4), (0, t+104)], 'dose', r=0, cap0=True, cap1=True, lines=False).line(flat(o*(q/c), t+104), closed=True)
    return s.move(RX, RY, 0)
def reservoir_lid():
    r = D.disc_d/2; k = D.knob_d/2; s = plate(circle(r+2, 60), [circle(3, 14)], 0, 3, 'acrylic', bevel=.3, seg=1) + plate(circle(r, 60), [circle(3, 14)], 3, 6, 'lid-orange', bevel=.4)
    s += lathe([(0, 6), (k-2, 6), (k-1.6, 11), (k, 12), (k, 20), (k-1.6, 21.4), (0, 21.4)], 'pump-white', r=[0, .4, .6, .8, .8, .6, 0], n=36); s += sum((box(1.2, 1.2, 7, 'pump-white', r=.3, seg=1).move(0, k-.2, 12.6).rot('Z', 18*i).finelines() for i in range(20)), Shape())
    return s.move(RX, RY, D.box_h)
def reservoir_barb():
    x, y, z = RX+.29*D.box_w, RY+.21*D.box_w, D.box_h; s = lathe([(1.2, -4), (4.6, -4), (4.6, 0), (9, .4), (9, 6), (7, 9), (4, 11), (2.4, 24), (1.2, 25)], 'key-yellow', r=[0, .5, 0, .6, 1, 1, 1, .4, 0], closed=True, n=30).move(x, y, z)
    return s + lathe([(1.4, 10), (2.3, 10), (2.3, z-4), (1.4, z-4)], 'acrylic', r=0, closed=True, n=16).move(x, y)
def tube_holder():
    w, a, b, t = D.holder_w, D.holder_long, D.holder_short, 4; gap = 26; z0 = 30; C = 'acrylic'
    s = box(w, a, t, C, r=.4).move(0, 0, z0) + box(w, t, gap+2*t, C, r=.4).move(0, a/2-t/2, z0) + plate(rounded_rect(w, b, .5, 1), [circle(3.2, 18, sx*.28*w, -4) for sx in (-1, 1)], 0, t, C, bevel=.2, seg=1).move(0, a/2-b/2, z0+gap+t)
    s += plate(rounded_rect(w, 28, .5, 1), [circle(3.4, 16, x, 0) for x in np.linspace(-.36, .36, 4)*w], 0, t, C, bevel=.2, seg=1).rot('X', 90).move(0, -a/2+t, z0-9)
    for sx in (-1, 1):
        sc = lathe([(0, 0), (3, 0), (3, 30), (5.4, 31), (5.4, 34), (9, 35), (9, 43), (0, 43)], 'pump-white', r=[0, .4, .2, .4, .4, .6, 1, 0], n=30); sc += sum((box(1.3, 1.2, 6.6, 'pump-white', r=.3, seg=1).move(0, 8.8, 35.8).rot('Z', 18*i).finelines() for i in range(20)), Shape()); s += sc.move(sx*.28*w, a/2-b/2-4, z0+10)
    for x in np.linspace(-.36, .36, 4)*w:
        s += lathe([(1.8, -8), (3.2, -8), (3.2, 9), (4.6, 9.4), (4.6, 13), (1.8, 13)], C, r=.3, closed=True, n=20).rot('X', 90).move(x, -a/2+3, z0-9); s += lathe([(0, 0), (2.6, 0), (4.4, 1), (4.4, 6), (0, 6.6)], C, r=.4, n=20).move(x, -a/2-7, z0-25) + tube([(x, -a/2-7, z0-19), (x, -a/2-7, z0-9)], 1.8, C, m=10)
    return s.move(-188, -10, 0)
def tubing():
    z = HZ+3-41; y = F-7; s = Shape(); b = (RX+.29*D.box_w, RY+.21*D.box_w, D.box_h+24)
    s += tube(smooth_path([(HX[2]+8.75, y, z+4), (HX[2]+12, y-6, z-3.2+3), (HX[2]+36, y-34, 3.2), (150, y-44, 3.2), (238, y-20, 3.2), (290, 0, 24), (292, 36, 130), (276, 42, 214), (b[0]+6, b[1]+4, b[2]+28), (b[0], b[1], b[2]-4)], 9), D.tube_od/2, 'tube-blue', m=10)
    hx = -188-.36*D.holder_w; s += tube(smooth_path([(HX[0]-8.75, y, z+4), (HX[0]-12, y-6, 3.2), (-60, y-40, 3.2), (-130, y-40, 3.2), (hx-8, -100, 3.2), (hx-4, -66, 14), (hx, -48, 20.6), (hx, -34, 21)], 9), D.tube_od/2, 'tube-lime', m=10)
    return s

A = Assembly('dosing-mcd3', 'Marine Color MCD-3-M dosing station', model='MCD-3-M', camera=dict(turn=-26, tilt=24))
at = lambda i: dict(at=(HX[i], F-1.8, HZ+3))
A.part('case', case, 'Case'); A.part('front-panel', front_panel, 'Front panel'); A.part('motor-2', lambda: motor(), 'Pump motor', at=(HX[1], F, HZ+3), group='motor')
A.part('motor-1', None, 'Pump motor', like='motor-2', at=(HX[0]-HX[1], 0, 0), group='motor'); A.part('motor-3', None, 'Pump motor', like='motor-2', at=(HX[2]-HX[1], 0, 0), group='motor')
A.part('pump-head-1', lambda: whole_head(), 'Pump head', group='pump-head', **at(0)); A.part('pump-head-3', None, 'Pump head', like='pump-head-1', at=(HX[2]-HX[0], 0, 0), group='pump-head')
A.part('head-base', lambda: head_base(), 'Pump head body', group='pump-head-2', **at(1)); A.part('rollers', rollers, 'Roller set', group='pump-head-2', **at(1)); A.part('tube-loop', tube_loop, 'Silicone pump tube', group='pump-head-2', depth='open', **at(1)); A.part('head-cap', lambda: head_cap(), 'Pump head cap', group='pump-head-2', **at(1))
A.part('tubing', tubing, 'Silicone tubing', depth='open'); A.part('reservoir', reservoir, 'Liquid reservoir, 2.5 litre', depth='open'); A.part('reservoir-lid', reservoir_lid, 'Reservoir lid'); A.part('reservoir-barb', reservoir_barb, 'Reservoir connector and hard tube', depth='open'); A.part('tube-holder', tube_holder, 'Tube holder, 4 tubes', depth='open')
A.stack('Y', ['case', ('motor-1', 'motor-2', 'motor-3'), 'front-panel', ('head-base', 'pump-head-1', 'pump-head-3'), 'rollers', 'tube-loop', 'head-cap'], 'front-panel', gap=20)
A.stack('Z', ['reservoir-lid', 'reservoir'], 'reservoir', gap=34) if not ONLY else None; A.slide('reservoir-barb', '+Z', 92); A.slide('tube-holder', '-X', 40); A.slide('tubing', '-Z', 0)
if __name__ == '__main__': run(A)

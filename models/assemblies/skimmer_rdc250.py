"""Marine Sources RDC-250 internal protein skimmer with the Red Devil SP-1 needle-wheel pump.
Centre of the cone is x=y=0. The pump lies along X inside the white stand: inlet at -X, motor at +X. Sizes in data/dims/skimmer-rdc250.json."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'))
from rfm import *

D = dims('skimmer-rdc250'); W = 'pump-white'; C = 'acrylic'; K = 'abs-black'; PZ = D.pump_z; PY = D.stub_y
alongx = lambda s, x=0: s.rot('Y', 90).move(x, PY, PZ)          # a lathe built on Z, laid along X at pump height

def tube_wall(r, t, z0, z1, mat=C, n=48): return lathe([(r-t, z0), (r, z0), (r, z1), (r-t, z1)], mat, r=.3, closed=True, n=n)

def lid():
    r = D.lid_d/2; s = lathe([(0, D.cup_z1), (r, D.cup_z1), (r, D.height), (0, D.height)], W, r=[0, .8, 1.2, 0], n=64)
    return s + lathe([(D.cup_d/2-5, D.cup_z1-4), (D.cup_d/2-2.8, D.cup_z1-4), (D.cup_d/2-2.8, D.cup_z1), (D.cup_d/2-5, D.cup_z1)], W, r=.4, closed=True, n=56)

def cup():
    s = tube_wall(D.cup_d/2, 2.4, D.cup_z0, D.cup_z1-.2, n=60) + tube_wall(D.neck_d/2, 2, D.collar_z1-4, D.neck_z1-4, n=40)
    f = D.flange_d/2; nk = D.neck_d/2+.2
    s += plate(circle(f, 64), [circle(nk, 40), circle(4.2, 20, -22, 0)], D.cup_z0-5.8, D.cup_z0, W, bevel=.6)
    s += lathe([(nk, D.neck_z1-4), (D.splash_d/2, D.neck_z1-4), (D.splash_d/2, D.neck_z1), (nk, D.neck_z1)], W, r=.6, closed=True, n=52)
    return s + lathe([(0, D.cup_z0-20.5), (4.7, D.cup_z0-20.5), (4.7, D.cup_z0-12), (4.1, D.cup_z0-11.4), (4.1, D.cup_z0-5), (0, D.cup_z0-5)], 'red-devil', r=[0, .8, .6, .3, 0, 0], n=24).move(-22, 0)

def collar():
    """White ring that joins cup to cone, with an arm out to the air pipe."""
    r = D.collar_d/2; s = lathe([(D.neck_d/2+.3, D.collar_z0), (r, D.collar_z0), (r, D.collar_z1), (D.neck_d/2+.3, D.collar_z1)], W, r=[0, 1, 1.4, 0], closed=True, n=56)
    px, py, pr = D.pipe_x, D.pipe_y, D.pipe_d/2; a = np.radians(np.linspace(78, -78, 14)); far = np.c_[px + (pr+4)*np.cos(a), py + (pr+4)*np.sin(a)]
    arm = np.vstack([[(r*.72, -r*.66)], far[::-1], [(r*.80, r*.55)]]); return s + plate(arm, [circle(pr+.2, 32, px, py)], D.collar_z0+2.2, D.collar_z0+7.4, W, bevel=.5)

def cone():
    b, t = D.cone_bot_d/2, D.cone_top_d/2; z0, z1 = D.plate_z+.2, D.collar_z0+4; w = 2.5
    return lathe([(b-w, z0), (b, z0), (t, z1), (t-w, z1)], C, r=.3, closed=True, n=60) + tube_wall(D.inner_d/2, 2, D.plate_z+4, D.inner_z1) + lathe([(D.inner_d/2+.1, D.ring_z-3.3), (D.ring_d/2, D.ring_z-3.3), (D.ring_d/2, D.ring_z+3.3), (D.inner_d/2+.1, D.ring_z+3.3)], W, r=.6, closed=True, n=52)

def base_plate():
    s = plate(circle(D.plate_r, 72), [circle(10.6, 32, D.stub_x, D.stub_y)], D.plate_z-6.2, D.plate_z, W, bevel=.8)
    return s + lathe([(D.cone_bot_d/2+.2, D.plate_z), (D.cone_bot_d/2+3, D.plate_z), (D.cone_bot_d/2+2.6, D.plate_z+3.4), (D.cone_bot_d/2+.2, D.plate_z+3.4)], W, r=.6, closed=True, n=64)

def stand():
    """Three-sided white stand; the pump sticks out left and right."""
    w, d, h = D.box_w, D.box_d, D.plate_z-6.3; t = 4; s = box(w, t, h, W, r=.7).move(0, -d/2+t/2, 0) + box(w, t, h, W, r=.7).move(0, d/2-t/2, 0)
    for sx, half in ((1, 27), (-1, 13)):
        o = np.array([(-d/2+t, 0), (PY-half, 0), (PY-half, PZ+half*.95), (PY+half, PZ+half*.95), (PY+half, 0), (d/2-t, 0), (d/2-t, h), (-d/2+t, h)]); s += plate(o, [], -t/2, t/2, W, bevel=.5).rot('X', 90).rot('Z', 90).move(sx*(w/2-t/2), 0, 0)
    return s

def air_column():
    """Red air pipe, white tee and outlet, clear silencer and its hose."""
    x, y = D.pipe_x, D.pipe_y; r = D.pipe_d/2; tr = D.tee_d/2; s = lathe([(r-2, D.tee_z1-14), (r, D.tee_z1-14), (r, D.pipe_z1), (r-2, D.pipe_z1)], 'red-devil', r=.3, closed=True, n=40).move(x, y)
    s += lathe([(r-1, D.tee_z0), (tr, D.tee_z0), (tr, D.tee_z1), (r+.2, D.tee_z1), (r+.2, D.tee_z1-15), (r-1, D.tee_z1-15)], W, r=[0, 1, 1.2, .4, 0, 0], closed=True, n=44).move(x, y)
    L = x-tr*.5-D.cone_bot_d/2+4; hx = D.cone_bot_d/2-7
    s += (lathe([(8, 0), (15, 0), (15, 4.5), (11, 6), (11, L), (8, L)], W, r=[0, 1, 1, .6, 0, 0], closed=True, n=40)).rot('Y', 90).move(hx, y, D.side_z)
    sx, sr = D.sil_x, D.sil_d/2; o = np.vstack([arc2(r+3, 90, 270, 18, x, y), arc2(sr+2.4, -90, 90, 18, sx, y)]); s += plate(o, [], D.pipe_z1, D.pipe_z1+5, W, bevel=.6)
    s += lathe([(sr-1.6, D.sil_z0+4), (sr, D.sil_z0+4), (sr, D.pipe_z1), (sr-1.6, D.pipe_z1)], C, r=.2, closed=True, n=36).move(sx, y) + lathe([(0, D.sil_z0-8), (2.6, D.sil_z0-8), (2.6, D.sil_z0), (sr+1, D.sil_z0+.4), (sr+1, D.sil_z0+4.4), (0, D.sil_z0+4.4)], W, r=[0, .4, .4, 1, 1, 0], n=36).move(sx, y)
    s += lathe([(1.4, D.pipe_z1+5), (2.9, D.pipe_z1+5), (2.6, D.pipe_z1+19), (1.4, D.pipe_z1+19)], W, r=.3, closed=True, n=20).move(sx, y)
    P = [(sx, y, D.sil_z0-4), (sx+3, y, D.sil_z0-40), (sx+11, y+1, 220), (sx+10, y+3, 150), (sx-4, y+12, 88), (sx-32, y+34, 66), (20, 42, 60), (-20, 38, 62), (-38, 20, 64), (-41, PY+1, 62), (-41, PY, PZ+21)]
    return s + tube(smooth_path(P, 7), 3.1, 'silicone', m=10, caps=True)

# ---------------------------------------------------------------- SP-1 pump
def pump_block():
    """Red finned motor block with its ridged black end cap."""
    w = D.block_w; h = D.block_h; L = D.block_x1-D.block_x0; q = 4; R = 'red-devil'
    o = [(-w/2, -h/2+q), (-w/2+q, -h/2), (w/2-q, -h/2), (w/2, -h/2+q), (w/2, h/2-q), (w/2-q, h/2), (-w/2+q, h/2), (-w/2, h/2-q)]
    s = wrap(polygon(o), [(1.2, 0), (0, 0), (0, L), (1.2, L)], R, r=.6, seg=2, cap0=True, cap1=True).rot('Z', -90).rot('Y', 90).rot('X', 0).move(D.block_x0, PY, PZ)
    top = PZ+h/2
    for y in (-14, -11, -8, -5, 5, 8, 11, 14): s += box(L-3, 1.6, 1.3, R, r=.3, seg=1).move((D.block_x0+D.block_x1)/2, PY+y, top-.3)      # two groups, smooth band between
    zf = PZ-h/2; s += box(L+4, w+3, 3, K, r=.6).move((D.block_x0+D.block_x1)/2, PY, zf-3.2)
    for sx in (-1, 1):
        for sy in (-1, 1): s += lathe([(0, 0), (9, 0), (8.6, 1), (4, 3.4), (3.4, zf-3), (0, zf-3)], 'rubber', r=[0, .3, .5, 1, 0, 0], n=26).move((D.block_x0+D.block_x1)/2+sx*(L/2-7), PY+sy*(w/2-7), 0)
    for sy in (-1, 1):
        s += box(L-3, 1.6, h-14, R, r=.4, seg=1).move((D.block_x0+D.block_x1)/2, PY+sy*(w/2+.2), PZ-h/2+7)
    cx0, cx1 = D.block_x1, D.cap_x1; s += wrap(rounded_rect(h+.6, w+.6, 5, 4), [(1, cx0), (0, cx0), (0, cx1-1), (2.4, cx1)], K, r=[0, .5, 2, 0], seg=2, cap0=True, cap1=True).rot('Y', 90).move(0, PY, PZ)
    for i in range(9): s += box(cx1-cx0-1.6, 2.4, 1.4, K, r=.4, seg=1).move((cx0+cx1)/2-.6, PY-w/2+7+i*(w-14)/8, top)
    s += tube(smooth_path([(cx1-3, PY+8, PZ+14), (cx1+10, PY+10, PZ+18), (cx1+30, PY+18, PZ+8), (cx1+46, PY+30, PZ-24)], 7), 3, 'rubber', m=8)
    return s + alongx(lathe([(17, 0), (23, 0), (23, 3), (17, 3)], K, r=.5, closed=True, n=48), D.block_x0-2.8)

def pump_seal(): return alongx(torus(20.4, 1.3, 'silicone-red', n=52, m=8), D.block_x0-4.4)

def needle_rotor():
    """Pin wheel: 22 pins in the outer ring, shorter rings inside, on a black magnet with white end bushes."""
    R = D.wheel_d/2; x1 = 0; s = lathe([(0, 0), (R, 0), (R, 1.8), (0, 1.8)], K, r=[0, .4, .4, 0], n=56); pin = lathe([(0, 0), (1.45, 0), (1.45, D.pin_l-.5), (0, D.pin_l)], K, r=[0, 0, .5, 0], n=10)
    pin.lines = pin.lines[-1:]; s += polar(pin.mirror('Z').move(R-1.6), int(D.pins_outer)) + polar(pin.mirror('Z').move(R-5.6), 16, start=8) + polar(pin.mirror('Z').move(R-9.6), 11, start=3)
    s += lathe([(0, -D.pin_l-1), (3.4, -D.pin_l-1), (4.4, 0), (0, 0)], K, r=.4, n=24) + lathe([(0, 1.8), (6.4, 1.8), (6, 10), (D.rotor_magnet_d/2, 11), (D.rotor_magnet_d/2, 11+D.rotor_magnet_l), (0, 11+D.rotor_magnet_l)], K, r=[0, 1, .6, 1.2, 1.2, 0], n=36)
    z1 = 11+D.rotor_magnet_l; bush = lathe([(0, 0), (4.6, 0), (4.6, 1.4), (3.6, 1.8), (3.4, 8.6), (0, 9.4)], W, r=[0, .4, .4, .3, 1.4, 0], n=24)
    s += lathe([(0, -D.pin_l-13), (1.7, -D.pin_l-13), (1.7, 0), (0, 0)], 'ceramic', r=0, n=14, lines=False) + bush.mirror('Z').move(z=-D.pin_l-9) + bush.move(z=z1+1) + lathe([(0, z1), (1.7, z1), (1.7, z1+2), (0, z1+2)], 'ceramic', r=0, n=14, lines=False)
    return alongx(s, D.stub_x+D.pin_l/2-.6)

def volute():
    """Black pump cover: water leaves through the top into the cone."""
    c = D.stub_x; r = 23; s = alongx(lathe([(12, -11), (r-3, -11), (r, -8), (r, 6.4), (r-2.2, 6.4), (r-2.2, -8.4), (12, -8.4)], K, r=[0, 2, 1, .4, .4, 1, 0], closed=True, n=56), c)
    z = D.plate_z; s += lathe([(7.4, PZ+17), (9.6, PZ+17), (9.6, z+15), (7.4, z+16)], K, r=.4, closed=True, n=36).move(c, PY) + lathe([(9.7, z), (11.4, z), (11.4, z+2.4), (9.7, z+2.4)], K, r=.4, closed=True, n=36).move(c, PY)
    for a in (45, 135, 225, 315): s += alongx(lathe([(0, 0), (3, 0), (3, 7), (0, 7)], K, r=[0, .5, .5, 0], n=16).move(r+.6, 0, -1).rot('Z', a), c)
    return s

def venturi():
    """Straight inlet pipe with the air spigot near its open end, as on the SP-1 photo."""
    x0 = D.inlet_x; L = D.stub_x-10-x0; r = D.inlet_d/2+1; s = lathe([(r-2, 0), (r, 0), (r, L-6), (r+1.6, L-5), (r+1.6, L), (r-2, L)], K, r=[.4, .8, .4, .5, .4, .4], closed=True, n=44).rot('Y', 90).move(x0, PY, PZ)
    return s + lathe([(1.4, r-1), (3.4, r-1), (3.2, r+3), (2.4, r+4), (2.4, r+13), (1.4, r+13)], K, r=.3, closed=True, n=20).move(x0+9, PY, PZ)

A = Assembly('skimmer-rdc250', 'Marine Sources RDC-250 protein skimmer', model='RDC-250', camera=dict(turn=-22, tilt=14))
for id, f, label in (('lid', lid, 'Cup lid'), ('cup', cup, 'Collection cup'), ('collar', collar, 'Collar and arm'), ('body', cone, 'Reaction cone'), ('air-column', air_column, 'Air pipe, silencer and hose'), ('base-plate', base_plate, 'Base plate'), ('stand', stand, 'Stand'),
                     ('venturi', venturi, 'Venturi inlet'), ('volute', volute, 'Pump cover'), ('needle-rotor', needle_rotor, 'Needle-wheel rotor'), ('pump-seal', pump_seal, 'Pump cover seal'), ('pump-block', pump_block, 'SP-1 motor block')):
    A.part(id, f, label, group='pump-sp1' if id in ('venturi', 'volute', 'needle-rotor', 'pump-seal', 'pump-block') else None, **(dict(depth='open') if id == 'pump-seal' else dict(depth=lambda V, a: np.maximum(a, .4)) if id in ('needle-rotor', 'air-column') else {}))
A.stack('Z', ['lid', 'cup', 'collar', 'body', 'base-plate', ('stand', 'volute')], 'stand', gap=26)
A.stack('X', ['pump-block', 'pump-seal', 'needle-rotor', 'volute', 'venturi'], 'volute', gap=16) if not ONLY else None
A.slide('stand', '-Y', 175); A.slide('air-column', '+X', 96)
if __name__ == '__main__': run(A)

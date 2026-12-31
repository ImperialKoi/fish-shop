"""JEBO UV-H36 inline UV clarifier. Order and parts follow JEBO's own UV-H drawing; sizes in data/dims/uv-h36.json.
Built lying along X on its feet: closed end at -X, screw cap at +X, hose barbs facing the viewer, as in the maker's photo."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'))
from rfm import *

D = dims('uv-h36'); K = 'abs-black'; L = D.total_l; AX = D.axis_h; R = D.tube_d/2; CAP = 44; HL = L-CAP      # HL: housing without the cap
lay = lambda s: s.rot('Y', 90).move(-L/2, 0, AX)                # lathes stand on Z; this lays them along X

def boss(s0):
    """Threaded socket that a hose barb screws into."""
    r = D.collar_d/2; return lathe([(r-1.5, 0), (r-1.5, R+6), (r+1, R+7), (r+1, D.collar_h-9), (r-3, D.collar_h-9), (r-3, 0)], K, r=[0, 1, .8, .8, 0, 0], n=40).move(s0-L/2, 0, AX)

def housing():
    r = R; head = [(r, HL-88), (D.ring_d/2, HL-86), (D.ring_d/2, HL-80), (r+1.5, HL-78), (r+2.5, HL-26), (r+6.5, HL-22), (r+6.5, HL), (r-2, HL), (r-2, HL-30)]
    s = lay(lathe([(0, 0), (r-7, 0), (r, 12), (r, 80), (r-.6, 81)] + [(r-.6, HL-89)] + head, K, r=[0, 7, 9, .4, .3, .4, .8, .8, .6, .8, 1.2, 1, .8, 0], n=56))
    s += lay(lathe([(r-2, HL-30), (r-3.5, HL-34), (r-3.5, 14), (0, 14)], K, r=0, n=56, lines=False))
    for a in range(0, 360, 30): s += box(5, 3, 7, K, r=.5).move(-3, 0, r+3.5).rot('X', a).move(HL-L/2-14, 0, AX).noline()          # thread stops behind the cap
    return s + boss(D.tail_port) + boss(D.head_port)

def clamp():
    """Saddle foot with an open ring that snaps round the tube."""
    w = D.clamp_w; r = R+1.2; t = 5; a = np.radians(np.linspace(-58, 238, 40)); outer = np.c_[(r+t)*np.cos(a), (r+t)*np.sin(a)]; inner = np.c_[r*np.cos(a), r*np.sin(a)][::-1]
    ring = plate(np.vstack([outer, inner]), [], -w/2, w/2, K, bevel=.7, seg=2)
    hw = D.foot_w/2; f = [(-hw, -AX), (hw, -AX), (hw, -AX+7), (hw-6, -AX+9), (r*.80+3, -r*.52), (r*.72, -r*.66)] + [(r*math.cos(q), r*math.sin(q)) for q in np.radians(np.linspace(-50, -130, 14))] + [(-r*.72, -r*.66), (-r*.80-3, -r*.52), (-hw+6, -AX+9), (-hw, -AX+7)]
    foot = plate(np.array(f), [stadium(16, 5.5, 8, -hw+15, -AX+3.6*0+12) if False else circle(2.6, 14, -hw+9, -AX+3.4)][:0], -w/2, w/2, K, bevel=.7, seg=2)
    slot = sum((plate(stadium(13, 5, 10), [], -.1, .5, 'rubber', bevel=0, lines=False).line(flat(stadium(13, 5, 10), .55), closed=True, fine=True).move(x*(hw-9), 0, -AX+8.6) for x in (-1, 1)), Shape())
    return (ring + foot).rot('X', 90).rot('Z', 90) + slot.rot('Z', 90)

def barb():
    """Stepped hose tail, 16/20/26 mm. Current units use a clear blue plastic."""
    z0 = D.collar_h-22; r = D.collar_d/2; a, b, c = D.barb_1/2, D.barb_2/2, D.barb_3/2; h = (D.tip_h-D.collar_h-3)/3
    H = D.collar_h; pr = [(r-3.4, z0), (r-3.4, H-9), (r+.6, H-8), (r+.6, H+1), (a-2.2, H+2)]
    for q, z in ((a, H+3), (b, H+3+h), (c, H+3+2*h)): pr += [(q-1.6, z), (q+.5, z+1.4), (q+.5, z+3), (q-1.5, z+h-2)]      # each step: undercut, sharp lip, long taper
    pr += [(c-1.6, D.tip_h), (c-3.4, D.tip_h), (c-3.4, z0)]
    s = lathe(pr, 'barb-blue', r=[0, .4, 1, 1, .5] + [.3, .4, .5, .8]*3 + [.6, .4, 0], closed=True, n=36)
    for k in range(18): s += box(2.4, 2, 7.6, 'barb-blue', r=.4, seg=1).move(0, r+.7, D.collar_h-7.4).rot('Z', k*20).finelines()
    return s

def ring_red(): return lay(torus(R+2.6, 2.3, 'silicone-red', n=64, m=10).move(z=HL+1))

def quartz():
    """Quartz sleeve in its black screw holder: the glass is closed at the far end."""
    f = D.quartz_flange_d/2; b = .82*f; g = .525*f; z1 = HL+3; z0 = z1-D.quartz_l; t = 1.5
    s = lathe(dome(g, z0, n=6, squash=.35) + [(g, z1-20), (g-t, z1-20)] + dome(g-t, z0+t, n=5, squash=.35)[::-1], 'quartz', r=0, n=36)
    h = lathe([(g-.5, z1-54), (b-3, z1-54), (b-3, z1-46), (b-1, z1-45), (b-1, z1-38), (b, z1-37), (b, z1-4), (f, z1-3), (f, z1+2), (g+1, z1+2), (g+1, z1-20), (g-.5, z1-20)], K, r=[0, 1, .4, .6, .5, .6, .4, 1, .8, .4, 0, 0], closed=True, n=52)
    for k in range(44): a = TAU*k/44; h.line([(b*math.cos(a)*1.004, b*math.sin(a)*1.004, z1-34), (b*math.cos(a)*1.004, b*math.sin(a)*1.004, z1-8)], fine=True)
    for k in range(26): h += box(3.4, 2, 7, K, r=.4, seg=1).move(0, b-2.4, z1-53.6).rot('Z', k*360/26).finelines()
    return lay(s + h + torus(f-3.2, 1.6, 'silicone', n=52, m=8).move(z=z1+2.4))

def lamp():
    """36 W compact lamp, four-pin 2G11 base."""
    r = D.lamp_tube_d/2; gap = 22.5; z1 = HL+20; z0 = z1-D.lamp_l; base = 44; s = Shape()
    for y in (-gap/2, gap/2):
        s += lathe(dome(r, z0, n=5) + [(r, z1-base), (0, z1-base)], 'lamp-glass', r=0, n=24).move(y=y)
        s += tube([(0, y-2.2, z1-base), (0, y-3, z1-base-15), (0, y+3, z1-base-15), (0, y+2.2, z1-base)], .45, 'steel', m=5)
    s += tube([(0, -gap/2, z0+r+7), (0, gap/2, z0+r+7)], 3.2, 'lamp-glass', m=10, caps=False)
    s += wrap(rounded_rect(23, 43, 6, 5), [(1.6, z1-base), (0, z1-base), (0, z1-9), (1.6, z1-9)], 'abs-white', r=1.2, cap0=True, cap1=True) + wrap(rounded_rect(17, 34, 4, 4), [(1, z1-10), (0, z1-10), (0, z1-6), (1, z1-6)], 'abs-white', r=.6, cap0=True, cap1=True)
    return lay(s + sum((lathe([(0, z1-6.5), (1.15, z1-6.5), (1.15, z1), (0, z1+.6)], 'brass', r=.3, n=12).move(y=y) for y in (-16.5, -5.5, 5.5, 16.5)), Shape()))

def cap():
    r = D.cap_d/2; z = HL-20; s = lathe([(R+7.4, z), (r-2, z), (r-2, z+30), (r-6, z+35), (16, z+37), (12, z+41), (12, z+50), (8, z+54), (4, z+54), (4, z+34), (R+7.4, z+30)], K, r=[0, .8, 2.4, 2, 1, 1, 1.4, 1, .5, 0, 0], closed=True, n=56)
    for k in range(D.grips): s += wrap(rounded_rect(13, 6, 2.6, 3), [(1.5, z+1), (0, z+1), (0, z+29), (1.5, z+31)], K, r=1.1, seg=2, cap0=True, cap1=True).move(0, r-2.6, 0).rot('Z', 360/D.grips*k)
    for k in range(12): s += box(2, 2, 8, K, r=.4, seg=1).move(0, 12.4, z+41.4).rot('Z', 30*k).finelines()
    s = lay(s); e = L/2 + 10
    return s + tube(smooth_path([(e-14, 0, AX), (e+4, 0, AX), (e+34, 4, AX-4), (e+70, 14, AX-22), (e+110, 18, AX-40), (e+160, 16, AX-46)], 6), 3.4, 'rubber', m=8)

A = Assembly('uv-h36', 'JEBO UV-H36 UV clarifier', model='UV-H36', camera=dict(turn=28, tilt=20))
A.part('housing', housing, 'Housing')
A.part('barb-in', lambda: barb().rot('X', 90), 'Hose barb, 16/20/26 mm', at=(D.tail_port-L/2, 0, AX), group='barb')
A.part('barb-out', None, 'Hose barb, 16/20/26 mm', like='barb-in', at=(D.head_port-D.tail_port, 0, 0), group='barb')
A.part('clamp-1', clamp, 'Mounting clamp', at=(D.clamp_1-L/2, 0, AX), group='clamp')
A.part('clamp-2', None, 'Mounting clamp', like='clamp-1', at=(D.clamp_2-D.clamp_1-66, 0, 0), group='clamp')
A.part('housing-seal', ring_red, 'Silicone sealing ring', depth='open')
A.part('quartz-sleeve', quartz, 'Quartz sleeve with holder')
A.part('uv-lamp', lamp, 'UV-C lamp, 36 W', depth='open')
A.part('end-cap', cap, 'Screw cap with lamp holder', depth=lambda V, a: np.maximum(a, .35))
A.stack('X', ['end-cap', 'uv-lamp', 'quartz-sleeve', 'housing-seal', 'housing'], 'housing', gap=26, gaps={'housing-seal': 18, 'quartz-sleeve': 20})
for i in ('barb-in', 'barb-out'): A.slide(i, '-Y', 64)
for i in ('clamp-1', 'clamp-2'): A.slide(i, '-Z', 74)
if __name__ == '__main__': run(A)

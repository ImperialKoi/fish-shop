"""SUNSUN JVP-102A wavemaker, with the optional magnet base. Sizes in data/dims/wavemaker-jvp102.json.
Shaped along Z with the nozzle down, then laid along X: nozzle at -X, suction cup at +X."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'))
from rfm import *

D = dims('wavemaker-jvp102'); K = 'abs-black'; AX = D.collar_d/2; E = D.ecc; ZC = D.nozzle_face; ZR = ZC+D.collar_w; L = D.body_l; N = 72
lay = lambda s: s.rot('Y', 90).move(-L/2, 0, AX)        # local +X becomes down
def ring(r, z, cx=0, p=2.0, up=0, down=0):
    """One loop of the housing. up and down raise the corner that carries the mount and the one opposite (local -X is up)."""
    q = superellipse(2*r, 2*r, p, N); a = np.arctan2(q[:, 1], -q[:, 0]); q = q*(1 + (up*np.clip(np.cos(a), 0, 1)**9 + down*np.clip(-np.cos(a), 0, 1)**9)/r)[:, None]; return np.c_[q + [cx, 0], np.full(len(q), z)]
def _len(r, p): return len(superellipse(2*r, 2*r, p, N))

CONE = [(24.6, D.nozzle_d/2+5.6, E*.75), (30, 32.5, E*.55), (38, 36.8, E*.25), (ZC, 39.4, 0)]      # z, radius, offset
REAR = [(ZR, D.rear_r1, 0, 2.0), (ZR+16, D.rear_r1-.8, 0, 2.0), (ZR+34, D.rear_r2, 0, 2.15), (ZR+43, D.rear_r2-1.2, 0, 2.7), (L-3, 32.6, 0, 3.8), (L, 30.8, 0, 3.8)]
def on(table):
    """Point and outward normal on a lofted skin at height z and angle a."""
    zs = [q[0] for q in table]; f = lambda z, k: np.interp(z, zs, [q[k] for q in table])
    def P(z, a):
        r, c = f(z, 1), f(z, 2); p = f(z, 3) if len(table[0]) > 3 else 2.0; k = (abs(math.cos(a))**p + abs(math.sin(a))**p)**(-1/p); return np.array([c + r*k*math.cos(a), r*k*math.sin(a), z])
    def at(z, a):
        p0 = P(z, a); u = P(z, a+.02)-P(z, a-.02); v = P(min(z+.4, zs[-1]), a)-P(max(z-.4, zs[0]), a); n = np.cross(u, v); return p0, n/np.linalg.norm(n)
    return at
def slots(table, angles, z0, z1, w):
    at = on(table); s = Shape()
    for a in angles:
        r = np.interp(z0, [q[0] for q in table], [q[1] for q in table]); s += slot_strip(lambda t, x, a=a: at(z0+(z1-z0)*t, a + x/r), 0, 1, w)
    return s

def front_cage():
    r, ri = D.nozzle_d/2, D.nozzle_id/2
    s = loft([ring(r, 0, E), ring(r+.2, 23, E), ring(r+.4, 24, E)] + [ring(q, z, c) for z, q, c in CONE] + [ring(37.4, ZC, 0), ring(30, 31, E*.5), ring(ri, 26, E), ring(ri, .6, E), ring(ri+.6, 0, E)], K, closed=True, ink=(0, 2, 3, 6, 11))
    s += lathe([(39.2, ZC-.6), (AX, ZC-.6), (AX, ZR), (37.2, ZR), (37.2, ZC-.6)], K, r=[0, 1, 1, 0, 0], closed=True, n=N)
    for k in range(-3, 4): s += box(1.6, 2.4, D.collar_w-1.6, K, r=.4, seg=1).move(-AX-.3, 0, ZC+.2).rot('Z', k*3.6).finelines()                 # thumb grip on top
    s += box(5, 9, D.collar_w+1, K, r=.8).move(AX+.6, 0, ZC-.8)                                                                  # catch underneath
    ang = [math.radians(a) for a in np.arange(D.cone_slot_pitch/2, 360, D.cone_slot_pitch) if 14 < a < 346 and abs(a-180) > 20]; s += slots(CONE, ang, 28.5, 43, 3.0)
    hub = np.c_[circle(D.nozzle_id/2*.27, 8, 0, 0, math.pi/8)]; s += plate(hub, [], 1.2, 9, K, bevel=.5).move(E, 0, 0)
    for a in (45, 135, 225, 315): s += box(D.nozzle_id/2-4.6, 2.2, 6, K, r=.4).move(D.nozzle_id/4+2.3, 0, 1.6).rot('Z', a).move(E, 0, 0)
    return lay(s)

def motor_body():
    lift = [(0, 0), (.6, 0), (3.2, 1), (5.6, 3), (8.4, 6), (8.2, 6)]; s = loft([ring(37, ZR-2)] + [ring(r, z, c, p, *u) for (z, r, c, p), u in zip(REAR, lift)], K, cap0=True, cap1=True, ink=(0, 5))
    half = 7.45*(D.rear_slots-1)/2; ang = [math.radians(sg*90 + d) for sg in (1, -1) for d in np.linspace(-half, half, int(D.rear_slots))]
    s += slots(REAR, ang, ZC+D.rear_slot_z0, ZC+D.rear_slot_z1, 3.0)
    s += lathe([(0, ZR-9), (D.magnet_d/2+4.5, ZR-9), (D.magnet_d/2+4.5, ZR-2), (0, ZR-2)], K, r=[0, .8, 0, 0], n=40).move(E) + lathe([(0, ZR-9.4), (D.magnet_d/2+1.2, ZR-9.4), (D.magnet_d/2+1.2, ZR-9.1), (0, ZR-9.1)], 'rubber', r=0, n=40).move(E)
    for k in (-1, 1): s.line([(-(ZR and q[1]) - u, k*7.5, q[0]) for q, u in zip(REAR[1:], (.8, 3.2, 5.4, 7.6, 7.4))], fine=True)      # edges of the swept boss
    s = lay(s)
    return s + tube(smooth_path([(L/2-6, 14, AX-22), (L/2+12, 16, AX-24), (L/2+40, 20, AX-32), (L/2+78, 24, AX-39)], 7), 2.6, 'rubber', m=8)

def rotor():
    """Two-blade propeller, square drive shaft, magnet, rubber end bush."""
    W = 'pump-white'; z0 = 12; m1 = z0+D.rotor_l-10; m0 = m1-D.magnet_l; hub = 4.4; R = D.prop_r
    s = lathe([(0, z0-3), (1.4, z0-3), (1.4, z0), (3.2, z0), (hub, z0+3), (hub, z0+25), (3.4, z0+27), (3.4, z0+29), (0, z0+29)], W, r=[0, .3, 0, .6, .8, .8, .4, 0, 0], n=24)
    nu, nv = 13, 7
    for k in range(2):
        u = np.linspace(0, 1, nu); v = np.linspace(0, 1, nv); T = []
        for a in v: rad = hub*.8 + (R*(.42+.58*np.sin(np.clip(u*1.02+.02, 0, 1)*math.pi)**.62) - hub*.8)*a; th = k*math.pi + u*1.95 - .35*a; T.append(np.c_[rad*np.cos(th), rad*np.sin(th), z0+2 + 20*u + 1.5*a])
        T = np.array(T); dn = np.array([0, 0, 1.5]); V = np.vstack([T.reshape(-1, 3), (T-dn).reshape(-1, 3)]); q = nu*nv; F = []
        for j in range(nv-1):
            for i in range(nu-1): a, b, c, d = j*nu+i, (j+1)*nu+i, (j+1)*nu+i+1, j*nu+i+1; F += [(a, b, c, d), (q+a, q+d, q+c, q+b)]
        rim = [(nv-1)*nu+i for i in range(nu)]; F += [(rim[i], q+rim[i], q+rim[i+1], rim[i+1]) for i in range(nu-1)]
        for i, fl in ((0, 1), (nu-1, 0)): F += [((j*nu+i, q+j*nu+i, q+(j+1)*nu+i, (j+1)*nu+i) if fl else (j*nu+i, (j+1)*nu+i, q+(j+1)*nu+i, q+j*nu+i)) for j in range(nv-1)]
        s.add(V, F, W); s.line(np.vstack([T[:, 0], T[-1], T[::-1, -1]]))
    s += box(6, 6, m0-z0-29, W, r=.6).move(z=z0+28.5) + lathe([(0, m0-2.2), (D.magnet_d/2+.6, m0-2.2), (D.magnet_d/2+.6, m0), (0, m0)], W, r=.4, n=36)
    s += lathe([(0, m0), (D.magnet_d/2, m0), (D.magnet_d/2, m1), (0, m1)], 'ferrite', r=[0, .2, .3, 0], n=36) + lathe([(0, m1), (D.magnet_d/2+.3, m1), (D.magnet_d/2+.3, m1+1.8), (0, m1+1.8)], W, r=.4, n=36)
    s += lathe([(0, m1+1.8), (1.3, m1+1.8), (1.3, m1+5), (0, m1+5)], 'steel', r=0, n=12) + lathe([(1.3, m1+4), (5, m1+4), (5.4, m1+6), (5.4, m1+12), (4.2, m1+13.6), (0, m1+13.6)], 'rubber', r=[0, .6, .6, 1, 1, 0], n=26)
    return lay(s.move(E, 0, 0))

def mount():
    """Suction cup with toggle lever and a ball joint."""
    p0 = np.array([L/2-4, 0, AX+34.]); d = np.array([.72, 0, .69]); c = p0 + d*31; q = Vector((0, 0, 1)).rotation_difference(Vector(d)).to_matrix().to_4x4(); put = lambda s, at: s.xf(Matrix.Translation(Vector(at)) @ q)
    s = tube([p0, p0+d*22], D.peg_d/2, K, m=14); r = D.socket_d/2
    s += put(lathe([(0, -8.5), (5.6, -8.2), (8.2, -4), (8.6, 0), (8.2, 4), (0, 8.4)], K, r=[0, 1, 2.5, 2.5, 2.5, 0], n=30, lines=False), c)
    s += put(lathe([(r-3.4, -4.6), (r-.6, -4.6), (r, -3), (r, 4.6), (r-1, 6), (r-3.4, 6)], K, r=.8, closed=True, n=36), c)
    for k in range(9): s += put(box(1.5, 1.4, 8, K, r=.3, seg=1).move(0, r-.1, -3.2).rot('Z', 40*k).finelines(), c)
    X = c[0]+28; zc = c[2]+4; R = D.cup_d/2; ax = lambda s: s.rot('Y', 90).move(X, 0, zc)
    s += ax(lathe([(0, -22), (8.5, -22), (10, -17), (12, -11), (20, -4.5), (R-1.5, .6), (R, 4), (R-1, 5), (R-6, 2.6), (0, 0)], K, r=[0, 1.5, 2, 3, 4, 2, 1, .8, 2, 0], n=52)) + ax(torus(R+.6, 1.1, 'silicone', n=52, m=8).move(z=4.2))
    s += tube([c+d*5, (X-20, 0, zc)], 6.4, K, m=16)
    s += box(17, 11, 5, K, r=1.2).rot('Y', -28).move(X-12, 0, zc+15) + box(5, 17, 8, K, r=1).move(X-15, 0, zc+10.5) + tube([(X-15, -10, zc+15), (X-15, 10, zc+15)], 2.6, K, m=12)
    return s

def base_inner():
    R = D.base_d/2; s = lathe([(0, 0), (R, 0), (R, 4), (R-1.6, 5), (R-1.6, 9), (R-5, 11), (15, 15), (11, 26), (11, 31), (7, 33), (0, 33)], K, r=[0, .8, .5, .5, 1.4, 3, 4, 3, 1, 1, 0], n=56)
    for k in [q for q in range(60) if q % 30 < 9]: a = TAU*k/60 - .42; s.line([(R*1.003*math.cos(a), R*1.003*math.sin(a), .8), (R*1.003*math.cos(a), R*1.003*math.sin(a), 3.6)], fine=True)
    return s + lathe([(0, 33), (3.6, 33), (3.6, 40), (2.7, 41), (2.7, 58), (0, 59)], K, r=[0, 0, .6, .4, .8, 0], n=20)
def base_outer():
    R = D.base_d/2-1; s = lathe([(0, 0), (R, 0), (R, 10), (0, 12)], K, r=[0, .8, 2.4, 0], n=56); t = box(5, 13, 4, K, r=.8).move(R+1.4, 0, .4); return s + t + t.rot('Z', 180)

A = Assembly('wavemaker-jvp102', 'SUNSUN JVP-102A wavemaker', model='JVP-102A', camera=dict(turn=-34, tilt=20))
A.part('front-cage', front_cage, 'Nozzle and intake cage'); A.part('rotor', rotor, 'Propeller and magnet rotor', depth=lambda V, a: np.maximum(a, .55)); A.part('motor-body', motor_body, 'Motor body and cable', extent=None)
A.part('mount', mount, 'Suction cup mount')
at = L/2+118
A.part('magnet-base-inner', lambda: base_inner().rot('Y', -90).move(at, 0, AX), 'Magnet base, inside half', option=True, group='magnet-base'); A.part('magnet-base-outer', lambda: base_outer().rot('Y', 90).move(at+34, 0, AX), 'Magnet base, outside half', option=True, group='magnet-base')
A.stack('X', ['motor-body', 'rotor', 'front-cage'], 'motor-body', gap=22); A.slide('mount', '+Z', 46)
if __name__ == '__main__': run(A)

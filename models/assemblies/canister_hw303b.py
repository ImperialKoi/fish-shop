"""SUNSUN HW-303B external canister filter. Shapes from the shop's product photos and the HW-3xx manual; sizes in data/dims."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lib'))
from rfm import *

D = dims('canister-hw303b'); P3 = 3.0          # P3: squareness of the whole family of outlines
S = D.seam_z; R = D.width_over_latches/2; LW = D.latch_w; rng = np.random.default_rng(7)
SIDES = [(0, -1), (1, 0), (0, 1), (-1, 0)]     # front, right, back, left

def side_xy(P, k):
    """Coordinates seen from side k: u along the face, v outward."""
    nx, ny = SIDES[k]; return P[:, 0]*-ny + P[:, 1]*nx, P[:, 0]*nx + P[:, 1]*ny

# ---------------------------------------------------------------- white pump head
def shell_sdf(P):
    z = P[:, 2] - S; r2 = P[:, 0]**2 + P[:, 1]**2
    d = smax(sd_superellipse(P, D.band_w, D.band_w, P3), (z - (D.shell_h - 20*r2/125**2))*.96, 17)
    for k in range(4):
        u, v = side_xy(P, k); Q = np.c_[u, v, z]
        d = smin(d, sd_box(Q, (0, R-30, -30), (LW/2+19, 30, 30+D.shell_h-23), 11), 11)
    for k in range(4):
        u, v = side_xy(P, k); Q = np.c_[u, v, z]
        if k % 2:   # left and right: a white cap covers the latch hinge
            cut = sd_box(Q, (0, R+8, -60), (LW/2+1.2, 18, 60+24), 2.5)
        else:       # front and back: open channel with a ledge for the bucket latch to hook over
            cut = np.minimum(sd_box(Q, (0, R+4, 50), (LW/2+1.2, 19, 36), 2.5), sd_box(Q, (0, R+8, -30), (LW/2+1.2, 15, 60), 2.5))
        d = smax(d, -cut, 2.4)
    st = np.hypot(np.maximum(np.abs(P[:, 0]) - (D.recess_w-D.recess_d)/2, 0), P[:, 1]-D.recess_y) - D.recess_d/2
    d = smax(d, -np.maximum(st, 15-z), 4.5)
    q = np.linalg.norm((P - np.array([0, 3, S+D.shell_h+3]))/np.array([33, 13, 7]), axis=1) - 1
    return smax(d, -q*7, 3)

def pump_head():
    lo, hi = (-R-4, -R-4, S-6), (R+4, R+4, S+D.shell_h+6)
    s = sdf_mesh(shell_sdf, lo, hi, 1.9, 'abs-white', adaptivity=.012, keep=.15, clip=[(S, 'below')])
    ink = lambda pts, **k: s.line(on_surface(shell_sdf, pts), **k)
    rim = stadium(D.recess_w+5, D.recess_d+5, 40, 0, D.recess_y); ink(flat(rim, S+D.shell_h-8), closed=True)
    fl = stadium(D.recess_w-5, D.recess_d-5, 40, 0, D.recess_y); s.line(flat(fl, S+15.3), closed=True, fine=True)
    dm = ellipse(31, 11.5, 40, 0, 3); ink(flat(dm, S+D.shell_h), closed=True, fine=True)
    for k in (1, 3):   # panel set into each side cap
        nx = SIDES[k][0]; q = np.array([(R-34, -26), (R-10, -30), (R-10, 30), (R-34, 26)]); L = resample(q, 60)
        ink(np.c_[L[:, 0]*nx, L[:, 1], np.full(60, S+34)], closed=True, fine=True)
    # black base that drops into the bucket
    B = superellipse(D.plug_w, D.plug_w, P3, 96); z0 = S-46; rx, ry = D.rotor_x, D.rotor_y; wr = D.cover_d/2
    prof = [(12, z0), (7, z0), (5, z0+8), (2.5, z0+9), (2.5, z0+17), (0, z0+18), (0, z0+27), (3.4, z0+28), (3.4, z0+34), (0, z0+35), (0, z0+50), (12, z0+50)]
    base = wrap(B, prof, 'abs-black', r=.8, seg=2, cap0=True, cap1=True)
    cyl = lambda x, y, r, h: lathe([(0, z0-1), (r, z0-1), (r, z0+h), (0, z0+h)], 'abs-black', r=0, n=48).move(x, y)
    for x, y, r, h in ((rx, ry, wr, 32), (D.port_x, D.port_y, 26.5, 14)): base = boolean(base, cyl(x, y, r, h))
    ow, od, oy = D.opening_w/2, D.opening_d/2, D.primer_y-3; base = boolean(base, wrap(ellipse(ow, od, 56, 0, oy), [(0, z0-1), (0, z0+30)], 'abs-black', r=0, cap0=True, cap1=True))      # the big oval opening
    base += lathe([(0, z0+27), (4.4, z0+27), (4.4, z0+32.5), (0, z0+32.5)], 'abs-black', r=[0, .6, 0, 0], n=20).move(rx, ry) + lathe([(0, z0+26.6), (1.9, z0+26.6), (1.9, z0+27.2), (0, z0+27.2)], 'slot', r=0, n=14).move(rx, ry)      # shaft seat
    well = lathe([(wr, z0), (wr+3.5, z0), (wr+3.5, z0-6), (wr, z0-6)][::-1], 'abs-black', r=.5, closed=True).move(rx, ry)
    sock = lathe([(26.5, z0), (29.5, z0), (29.5, z0-7), (26.5, z0-7)][::-1], 'abs-black', r=.5, closed=True).move(D.port_x, D.port_y)
    lug = box(5, 8, 5, 'abs-black', r=.5).move(0, 30, z0-6.5); sock += (lug + lug.rot('Z', 180)).rot('Z', 25).move(D.port_x, D.port_y)
    # ribs run out from the rotor well, which sits off centre in the real head, and carry on past the openings
    ribs = Shape(); half = D.plug_w/2-9; ok = lambda x, y: abs(x/half)**P3 + abs(y/half)**P3 < 1 and np.hypot(x-D.port_x, y-D.port_y) > 32 and (x/(ow+2.5))**2 + ((y-oy)/(od+2.5))**2 > 1
    for a in np.arange(int(D.ribs))*360/int(D.ribs) + 10:
        c, si = math.cos(math.radians(a)), math.sin(math.radians(a)); st = None
        for q in np.arange(wr+4, 200, 1.5):
            on = ok(rx+q*c, ry+q*si)
            if on and st is None: st = q
            if not on and st is not None:
                if q-st > 7: ribs += box(q-st, 2, 4, 'abs-black', r=.3).move((q+st)/2, 0, z0-3.8).rot('Z', a).move(rx, ry)
                st = None
    ports = sum((lathe([(14, S+12), (17, S+12), (17, S+23), (14, S+23)], 'abs-black', r=.6, closed=True, n=36).move(x, D.recess_y)
                 + box(7, 5, 8, 'abs-black', r=.4).move(x + (19 if x > 0 else -19)*-1, D.recess_y, S+14) for x in (-D.tap_spacing/2, D.tap_spacing/2)), Shape())
    # viewing window for the UV lamp
    wx, wy = D.window_x, D.window_y; zt = S+D.shell_h-10
    win = lathe([(24, zt-4), (24, zt+4), (20, zt+7), (17.5, zt+8), (15.5, zt+23), (0, zt+26)], 'quartz', r=[0, 1.2, .8, 1.5, 6, 0], seg=4, n=40)
    eye = lathe([(0, zt+4), (12, zt+4), (12, zt+15), (0, zt+17)], 'uv-glow', r=1.5, n=28)
    cable = tube(smooth_path([(74, 92, S+12), (84, 112, S+14), (96, 140, S+4), (112, 152, S-40), (104, 158, S-96), (118, 160, S-150)], 6), 3.3, 'rubber', m=8)
    boot = lathe([(6.5, 0), (6.5, 5), (4.2, 18), (3.3, 18)], 'rubber', r=.8, n=20).rot('X', -78).move(76, 98, S+12)
    return s + base + well + sock + ribs + ports + (win + eye).move(wx, wy) + cable + boot

def primer():
    r = D.primer_d/2; z = S+D.shell_h-16
    ring = lathe([(0, z), (r, z), (r-2.2, z+30), (r-8, z+30), (r-9, z+27), (0, z+27)], 'abs-grey', r=[0, 0, 2.2, .8, 0, 0], n=72)
    cap = lathe([(r-9.4, z+26), (r-9.4, z+29), (0, z+36)], 'button-blue', r=[0, 2, 0], n=72)
    dome = lambda q: z+29 + 7*(1-(q/(r-9.4))**2) - 1.2
    dots = Shape(); bump = lathe([(1.25, 0), (1, .7), (0, 1.0)], 'button-blue', r=0, n=8, lines=False)
    for q, n in ((7, 6), (15, 12), (23, 18), (31, 24), (38, 28)):
        for k in range(n): a = TAU*(k+.5*(n % 4))/n; dots += bump.move(q*math.cos(a), q*math.sin(a), dome(q)+.4)
    return (ring + cap + dots).move(0, D.primer_y)

# ---------------------------------------------------------------- latches
def latch():
    """The 'pressing buckle', seen from the front: face towards -Y, top at z=0, hanging down."""
    L = D.latch_l; prof = lambda z: -8.5*np.clip((-z-L*.52)/(L*.48), 0, 1)**2 + 1.6*np.sin(np.clip(-z/L, 0, 1)*math.pi)   # bellies out, then tucks under
    def f(P):
        x, v, z = P[:, 0], -P[:, 1], P[:, 2]; o = v - prof(z)
        body = smax(smax(smax(np.abs(x)-LW/2, o, 4), -o-13, 1.5), np.maximum(z, -z-L), 3)
        hollow = np.maximum(np.maximum(np.abs(x)-LW/2+3.5, o+3.5), np.maximum(z+4, -z-L-9)); notch = np.hypot(x, (z+L+7)*1.08) - 29
        return smax(smax(body, -hollow, 1), -notch, 2.5)
    s = sdf_mesh(f, (-LW/2-3, -6, -L-4), (LW/2+3, 26, 4), 1.35, 'abs-grey', adaptivity=.01, keep=.2)
    e = [(-LW/2+1, z) for z in np.linspace(-1.5, -L+1, 26)]
    for sx in (1, -1): s.line(on_surface(f, [(sx*x, -prof(z), z) for x, z in e]))
    s.line(on_surface(f, [(x, 0, -1) for x in np.linspace(-LW/2+1.5, LW/2-1.5, 14)]))
    a = np.radians(np.linspace(12, 168, 24)); s.line(on_surface(f, [(30.5*math.cos(t), -prof(-L-7+28.2*math.sin(t)), -L-7+28.2*math.sin(t)) for t in a]))
    s.line([(x, -prof(-.24*L)-.25, -.24*L) for x in (-LW/2+.6, LW/2-.6)], fine=True)
    w = 24; b = [(-w, 15.4, -L+30), (-w, 15.4, -L+72), (-w+5, 15.4, -L+78), (w-5, 15.4, -L+78), (w, 15.4, -L+72), (w, 15.4, -L+30)]     # folded up behind the panel, out of sight until the latch comes off
    return s + tube(resample3(b, 40), 1.35, 'steel', m=8)

def resample3(P, n):
    P = np.array(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; u = np.linspace(0, d[-1], n)
    return np.c_[[np.interp(u, d, P[:, k]) for k in range(3)]].T

# ---------------------------------------------------------------- bucket
def body_w(z): return D.body_w_bottom + (D.body_w_top-D.body_w_bottom)*np.clip(z/S, 0, 1)
def bucket_sdf(P):
    z = P[:, 2]; k = body_w(z)/D.body_w_top; Q = P.copy(); Q[:, :2] = P[:, :2]/k[:, None]
    d = smax(sd_superellipse(Q, D.body_w_top, D.body_w_top, P3)*k, -z+5, 7)
    band = smax(sd_superellipse(P, D.band_w, D.band_w, P3), S-D.band_h-z, 9); d = smin(d, band, 5)
    for i in range(4):
        u, v = side_xy(P, i); q = np.c_[u, v, z]
        c = sd_box(q, (0, R-30, S-30), (LW/2+19, 30, 66), 12)
        d = smin(d, c, 8)
    for i in range(4):
        u, v = side_xy(P, i); q = np.c_[u, v, z]
        d = smax(d, -sd_box(q, (0, R+6, S), (LW/2+1.2, 17, 140), 2.5), 2.4)
    # narrow where the trays sit, wider in the collar where the head and its seal seat
    W = body_w(z)-7; k = W/D.body_w_top; Q[:, :2] = P[:, :2]/k[:, None]; trays = np.maximum(sd_superellipse(Q, D.body_w_top, D.body_w_top, P3)*k, 9-z)
    collar = np.maximum(sd_superellipse(P, D.plug_w+4, D.plug_w+4, P3), S-50-z); return smax(d, -np.minimum(trays, collar), 1.2)

def bucket():
    # latch band and cheeks are a blended form; the plain wall below is swept, so it shades like glass
    cut = S-106; s = sdf_mesh(bucket_sdf, (-R-4, -R-4, cut-6), (R+4, R+4, S+5), 2.0, 'abs-white', adaptivity=.012, keep=.13, clip=[(S, 'above'), (cut, 'below')], ink_clip=True)
    s.lines = [l for l in s.lines if abs(l[:, 2].mean()-S) < 1]     # no line where wall meets band
    O = superellipse(D.body_w_top, D.body_w_top, P3, 112); ins = lambda z: (D.body_w_top-body_w(z))/2
    zs = [30, 58, 86, 112, S-150, S-130, S-117, S-109]; wall = wrap(O, [(ins(0)+9, 5), (ins(5), 5)] + [(ins(z)+.02, z) for z in zs] + [(ins(cut)+.12, cut+3)], 'abs-white', r=[0, 7]+[0]*9, seg=3, cap0=True)
    inner = wrap(O, [(ins(cut)+3.7, cut+3)] + [(ins(z)+3.5, z) for z in zs[::-1]] + [(ins(9)+3.5, 9), (ins(9)+14, 9)], 'abs-white', r=[0]*9+[5, 0], seg=3, cap1=True, lines=False)
    wall.lines = wall.lines[:1]; s += wall + inner
    # ripple mark moulded into the four corners of the band
    for q in range(4):
        a = math.radians(45+90*q); c, si = math.cos(a), math.sin(a); r0 = D.band_w/2*2**(.5-1/P3)
        for rad in (13, 23, 33):
            t = np.radians(np.linspace(8, 172, 22)); u = rad*1.25*np.cos(t); h = S-D.band_h+10+rad*np.sin(t)
            s.line(on_surface(bucket_sdf, np.c_[r0*c - u*si, r0*si + u*c, h]), fine=True)
        t = np.linspace(-34, 34, 30); s.line(on_surface(bucket_sdf, np.c_[r0*c - t*si, r0*si + t*c, np.full(30, S-D.band_h+1)]))
    return s

def foot(q):
    a0 = math.radians(45+90*q); r0 = D.body_w_bottom/2*2**(.5-1/P3)
    def f(P):
        z = P[:, 2]; k = (body_w(z))/D.body_w_top; Q = P.copy(); Q[:, :2] = P[:, :2]/k[:, None]; b = sd_superellipse(Q, D.body_w_top, D.body_w_top, P3)*k
        t = (np.arctan2(P[:, 1], P[:, 0]) - a0 + math.pi) % TAU - math.pi; arcl = np.abs(t)*r0*1.05
        top = D.foot_h*(1-np.clip(arcl/D.foot_half, 0, 2)**3.4); sh = smax(b-3.4, -b-1.5, 1); return smax(sh, (z-top)*.72, .8)
    c, si = math.cos(a0), math.sin(a0); m = np.array([c*92, si*92]); lo = (m[0]-62, m[1]-62, -5); hi = (m[0]+62, m[1]+62, D.foot_h+5)
    s = sdf_mesh(f, lo, hi, 1.4, 'abs-grey', adaptivity=.01, keep=.17, clip=[(.4, 'below')])
    q = np.sin(np.linspace(-1, 1, 60)*math.pi/2)*(D.foot_half-.4); t = q/(r0*1.05); L = np.c_[r0*np.cos(a0+t), r0*np.sin(a0+t), D.foot_h*(1-(np.abs(q)/D.foot_half)**3.4)-.2]
    def face(P): k = body_w(P[:, 2])/D.body_w_top; Q = P.copy(); Q[:, :2] = P[:, :2]/k[:, None]; return sd_superellipse(Q, D.body_w_top, D.body_w_top, P3)*k - 3.4
    return s.line(on_surface(face, L, lift=.45))

# ---------------------------------------------------------------- trays and media (strap runs left to right)
def slots(W, Dp, rows, pitch, width, clear, holes=(), counts=None):
    """Rows of slots. counts gives the number in each row, as counted on the real part; without it the rows run edge to edge."""
    out = []; n = int(W/2/pitch)
    for j, (y0, y1) in enumerate(rows):
        for x in ([i*pitch for i in range(-n, n+1)] if counts is None else [(i-(counts[j]-1)/2)*pitch for i in range(int(counts[j]))]):
            lim = Dp/2*max(0, 1-(abs(x)/(W/2))**P3)**(1/P3) - clear; a, b = max(y0, -lim), min(y1, lim); segs = [(a, b)]
            for hx, hy, hr in holes:
                if abs(x-hx) < hr+width: h = math.sqrt(max(0, (hr+width)**2-(x-hx)**2)); segs = [t for s0, s1 in segs for t in ((s0, min(s1, hy-h)), (max(s0, hy+h), s1))]
            out += [stadium(width, s1-s0, 4, x, (s0+s1)/2) for s0, s1 in segs if s1-s0 > width*2]
    return out

def tray():
    W, Dp, H = D.tray_w, D.tray_d, D.tray_h; rim = superellipse(W, Dp, P3, 80); flr = offset(rim, -8); px, py = D.port_x, D.port_y; pr = D.port_d/2
    rows = [(-Dp*.37, -Dp*.205), (-Dp*.185, -Dp*.045), (Dp*.045, Dp*.185), (Dp*.205, Dp*.37)]
    s = plate(offset(flr, -1.5), slots(W-22, Dp-22, rows, 5.7, 2.5, 6, [(px, py, pr+3)], (D.slots_outer, D.slots_inner, D.slots_inner, D.slots_outer)) + [stadium(2.5, 7, 4, sx*(D.slots_inner+1)/2*5.7, sy*D.tray_d*.062) for sx, sy in ((-1, -1), (-1, 1), (1, 1))] + [circle(pr-2, 40, px, py)], 0, 2.4, 'abs-black', bevel=0, fine_holes=True, hole_z=2.42)
    s += wrap(rim, [(9.6, 0), (8, 0), (1.6, H-5), (0, H-5), (0, H), (2.6, H), (3.6, H-6), (10, 2.4)], 'abs-black', r=[0, 1.2, .4, .5, .5, .4, .4, 0], seg=2)
    for a in range(-6, 7):       # flutes moulded into the side walls
        for sx in (1, -1): t = a*8.5; lim = W/2*(1-(abs(t)/(Dp/2))**P3)**(1/P3); s.line([(sx*(lim-10.5), t, 5), (sx*(lim-6.6), t, 32)], fine=True)
    s += box(W-15, 19.5, 2.6, 'abs-black', r=.5).move(0, 0, H-11) + sum((box(4, 27, 13, 'abs-black', r=.5).move(sx*(W/2-6.4), 0, H-17) for sx in (1, -1)), Shape())
    pipe = lathe([(pr-2.2, 1), (pr+1.5, 1), (pr+1.5, 4), (pr, 4.6), (pr, H-9), (pr-2.2, H-9)], 'abs-black', r=[0, .5, .5, .4, .5, .5], closed=True, n=44)
    for k in range(20):
        a = TAU*k/20; c, si = math.cos(a)*(pr+.15), math.sin(a)*(pr+.15)
        for z0, z1 in ((9, 27), (31, 49)): pipe.line([(c, si, z0), (c, si, z1)], fine=True)
    return s + pipe.move(px, py)

def tray_lid():
    W, Dp = D.tray_w-2, D.tray_d-2; O = superellipse(W, Dp, P3, 80); px, py, pr = D.port_x, D.port_y, D.port_d/2; hs = [(px, py, pr+2.5), (0, 26, 10.5), (0, -26, 10.5), (0, 0, 5.5)]
    rows = [(-Dp*.43, -Dp*.235), (-Dp*.215, -Dp*.012), (Dp*.012, Dp*.215), (Dp*.235, Dp*.43)]
    s = plate(offset(O, -3), slots(W-10, Dp-10, rows, 5.4, 2.3, 7, hs) + [circle(pr, 40, px, py), circle(9, 28, 0, 26), circle(9, 28, 0, -26), circle(3.5, 16)], 0, 2.4, 'abs-black', bevel=0, fine_holes=True, hole_z=2.42)
    s += wrap(O, [(5, 0), (0, 0), (0, 9), (2.4, 9), (3.4, 2.4), (5, 2.4)], 'abs-black', r=[0, .8, .5, .5, .4, 0], seg=2)
    return s + lathe([(pr, 0), (pr+2.6, 0), (pr+2.6, 11), (pr, 11)], 'abs-black', r=.4, closed=True, n=44).move(px, py)

def pad(mat, h, kind):
    O = offset(superellipse(D.tray_w, D.tray_d, P3, 80), -8.5)
    # small bites where the tray strap comes down
    pts = []
    for x, y in O: pts.append((math.copysign(min(abs(x), D.tray_w/2-19), x) if abs(y) < 13 else x, y))
    s = plate(np.array(pts), [circle(D.port_d/2+1, 36, D.port_x, D.port_y)], 0, h, mat, bevel=min(1.6, h*.2), seg=2)
    ok = lambda x, y: (abs(x)/(D.tray_w/2-19))**P3 + (abs(y)/(D.tray_d/2-19))**P3 < 1 and math.hypot(x-D.port_x, y-D.port_y) > D.port_d/2+7
    for _ in range(230 if kind == 'cells' else 190):
        x, y = rng.uniform(-86, 86, 2)
        if not ok(x, y): continue
        if kind == 'cells':  c = circle(rng.uniform(1.6, 3.6), 6, x, y, rng.uniform(0, 6)); s.line(np.c_[c, np.full(6, h+.12)], closed=True, fine=True)
        else: a = rng.uniform(0, 3.14); l = rng.uniform(2, 5); s.line([(x, y, h+.12), (x+l*math.cos(a), y+l*math.sin(a), h+.12)], fine=True)
    return s

# ---------------------------------------------------------------- the works
def rotor():
    """Six straight blades, a flange at their root, a long collar, then the magnet. Blades at the bottom, where water enters."""
    sr = D.shaft_d/2; md, bd, bh = D.magnet_d, D.blade_d, D.blade_h; h0 = (D.rotor_len-D.rotor_body_l)/2; m0 = h0+bh+D.collar_l; m1 = m0+D.magnet_l; K = 'rotor-yellow'
    s = lathe([(sr+.2, h0), (4.4, h0), (4.4, h0+bh-.6), (8.4, h0+bh-.4), (8.4, h0+bh+1.3), (6.4, h0+bh+1.6), (6.4, m0), (sr+.2, m0)], K, r=[0, .7, 0, .5, .5, .3, 0, 0], n=36)
    s += polar(box(2.1, bd/2-3.4, bh, K, r=.4).move(0, (bd/2+3.4)/2, h0), 6)
    s += lathe([(sr+.2, m0), (md/2+.4, m0), (md/2+.4, m0+2.4), (sr+.2, m0+2.4)], 'pump-white', r=.4, n=40)
    s += lathe([(sr+.2, m0+2.4), (md/2, m0+2.4), (md/2, m1), (sr+.2, m1)], 'ferrite', r=[0, .3, .9, 0], n=40)
    return s + lathe([(sr+.2, m1), (md*.30, m1), (md*.24, m1+2.6), (sr+.2, m1+2.6)], 'pump-white', r=.4, n=32)

def shaft():
    """The bare ceramic rod. This, without the bushes, is what the shop sells."""
    L = D.rotor_len; r = D.shaft_d/2; return lathe([(0, 1.5), (r, 1.5), (r, L-1.5), (0, L-1.5)], 'ceramic', r=.2, n=16)

def bush():
    r = D.shaft_d/2; return lathe([(0, 0), (3.3, 0), (3.7, 1.2), (3.7, 8.2), (3, 9.3), (r, 9.3)], 'rubber', r=[0, 1, .8, .8, .5, 0], n=24)

def rotor_cover():
    r = D.cover_d/2; hole = []
    for q in range(4):
        a = np.radians(np.linspace(9, 81, 10)+90*q); b = np.radians(np.linspace(68, 22, 5)+90*q); hole.append(np.r_[np.c_[10.4*np.cos(a), 10.4*np.sin(a)], np.c_[4.8*np.cos(b), 4.8*np.sin(b)]])
    s = plate(circle(r-3.2, 60), hole + [circle(1.5, 12)], 4, 7, 'abs-black', bevel=.3, seg=1)
    s += lathe([(r-4, 0), (r, 0), (r, 5), (r-3.4, 5), (r-3.4, 11), (r-6.4, 11), (r-6.4, 7), (r-6, 4)], 'abs-black', r=.5, closed=True, n=60)
    s += lathe([(1.5, 0), (4.4, 0), (4.4, 4.2), (1.5, 4.2)], 'abs-black', r=.4, closed=True, n=24)
    lug = box(6, 7, 4.4, 'abs-black', r=.5).move(r+1.4, 0, .3); return s + lug + lug.rot('Z', 180)

def quartz_tube():
    r, L = D.quartz_d/2, D.quartz_l; t = 1.6    # closed end down
    g = lathe(dome(r, 0, n=6) + [(r, L-24), (r-t, L-24)] + dome(r-t, t, n=5)[::-1], 'quartz', r=0, n=32)
    c = lathe([(r-2.6, L-30), (r+1.6, L-30), (r+1.6, L-15), (r+6, L-13), (r+6, L), (r-1, L), (r-1, L-14), (r-2.6, L-16)], 'silicone', r=.6, closed=True, n=44)
    for z in (L-10, L-3.2): c += torus(r+6.1, 1.3, 'silicone-red', n=44, m=8).move(z=z)
    ear = box(4, 7, 4, 'silicone', r=.5).move(r+3, 0, L-24); return g + c + ear + ear.rot('Z', 180)

def uv_lamp(length=129, tubes_d=12.4, gap=14.6):
    """G23 two-pin lamp, base up."""
    s = Shape(); r = tubes_d/2; z0 = r
    for x in (-gap/2, gap/2): s += lathe(dome(r, 0, n=5) + [(r, length), (0, length)], 'lamp-glass', r=0, n=22).move(x=x)
    s += tube([(-gap/2, 0, r+3), (gap/2, 0, r+3)], 2.6, 'lamp-glass', m=10, caps=False)
    for x in (-gap/2, gap/2): s += tube([(x-1.6, 0, length), (x-2.4, 0, length-9), (x+2.4, 0, length-9), (x+1.6, 0, length)], .35, 'steel', m=5)
    s += wrap(rounded_rect(32, 17, 8, 5), [(1.5, length-2), (0, length-2), (0, length+13), (1.5, length+13)], 'steel', r=.8, cap0=True, cap1=True)
    s += wrap(rounded_rect(33.5, 18.5, 8, 5), [(1.5, length+12), (0, length+12), (0, length+15.5), (1.5, length+15.5)], 'abs-white', r=.6, cap0=True, cap1=True)
    s += box(15.5, 12, 23, 'abs-white', r=.8, z=length+15) + box(5, 1.6, 8, 'abs-light', r=.3, z=length+22).move(y=-6.3)
    return s + sum((lathe([(0, length+15), (1.2, length+15), (1.2, length+22), (0, length+22.6)], 'brass', r=.3, n=12).move(x=x) for x in (-11.5, 11.5)), Shape())

def valve_block():
    w, dp = D.recess_w-16, D.recess_d-19; t = D.tap_spacing/2; K = 'abs-black'     # local z=0 is the underside of the block
    s = wrap(stadium(w, dp, 24), [(5, 0), (1.5, 0), (0, 24), (5, 27)], K, r=[0, 1.5, 3.5, 0], seg=3, cap0=True, cap1=True)
    for sx in (-1, 1):
        s += lathe([(0, -11), (11.5, -11), (13, -9), (13, 1), (0, 1)], K, r=[0, .8, .6, 0, 0], n=28).move(sx*t) + torus(13.2, 1.4, 'rubber', n=28, m=8).move(sx*t, 0, -5)
        s += lathe([(19, 24), (18, 41), (14, 43), (0, 43)], K, r=[0, 2.5, .8, 0], n=30).move(sx*t)
        nut = lathe([(12, 0), (14.8, 0), (15.6, 2), (15.6, 17), (13.4, 20), (9.5, 20)], K, r=.8, n=28)
        rib = box(2.6, 2.4, 16, K, r=.4, seg=1).move(0, -15.9, 1.6); nut += polar(rib.finelines(), 14)
        neck = lathe([(12.6, -9), (12.6, 2), (0, 2)], K, r=.6, n=28); tail = lathe([(10.4, 19), (10.4, 26), (9.2, 34), (6.6, 34), (6.6, 22), (0, 22)], K, r=[0, .5, .8, .5, 0, 0], n=24)
        s += (neck + nut + tail).move(z=5).rot('X', 16).rot('Y', sx*4).move(sx*t, 0, 43)
    lev = box(30, 33, 3, K, r=.6).move(0, -4, 27) + sum((box(3.2, 27, 2.2, K, r=.5).move(x, -5, 29.6) for x in (-10.5, -3.5, 3.5, 10.5)), Shape())
    pdl = plate(np.r_[rounded_rect(26, 24, 2, 3), ][:], [], 0, 3, K, bevel=.6) + plate(rounded_rect(34, 10, 4.8, 5, 0, 15), [], 0, 3, K, bevel=.6)
    return s + lev + pdl.rot('X', 62).move(0, 17, 40)

def seal(): return torus(0, 2.7, 'rubber', m=10, outline=offset(superellipse(D.plug_w, D.plug_w, P3, 96), -1.2))

A = Assembly('canister-hw303b', 'SUNSUN HW-303B canister filter', model='HW-303B', camera=dict(turn=32, tilt=20))
zb = S-46; tz = [9.5 + i*D.tray_pitch for i in range(3)]; lidz = tz[2]+D.tray_h-6
A.part('valve-block', valve_block, 'Inlet and outlet valve', at=(0, D.recess_y, S+26))
A.part('primer', primer, 'Primer button')
A.part('pump-head', pump_head, 'Pump head', extent=(S-56, S+D.shell_h+16))
A.part('uv-lamp', uv_lamp, 'UV lamp, 9 W G23', at=(D.port_x, D.port_y, zb-116), depth='open')
A.part('quartz-tube', quartz_tube, 'Waterproof quartz tube', at=(D.port_x, D.port_y, zb-D.quartz_l+7))
A.part('rotor', rotor, 'Impeller rotor', at=(D.rotor_x, D.rotor_y, zb-4-6))
A.part('bush-top', lambda: bush().mirror('Z').move(z=D.rotor_len), 'Rubber bush', at=(D.rotor_x, D.rotor_y, zb-4-6), depth='open')
A.part('shaft', shaft, 'Ceramic shaft', at=(D.rotor_x, D.rotor_y, zb-4-6), depth='open')
A.part('bush-bottom', bush, 'Rubber bush', at=(D.rotor_x, D.rotor_y, zb-4-6), depth='open')
A.part('cover-gasket', lambda: torus(D.cover_d/2-2.6, 1.15, 'rubber', n=60, m=8), 'Rotor cover gasket', at=(D.rotor_x, D.rotor_y, zb-7), depth='open')
A.part('rotor-cover', rotor_cover, 'Rotor cover', at=(D.rotor_x, D.rotor_y, zb-14.5))
A.part('head-seal', seal, 'Main sealing ring', at=(0, 0, S-15), depth='open')
A.part('tray-lid', tray_lid, 'Top tray lid', at=(0, 0, lidz))
A.part('floss-pad', lambda: pad('floss-white', 8, 'fibres'), 'Fine filter pad', at=(0, 0, tz[2]+D.tray_h-26))
A.part('foam-pad', lambda: pad('foam-blue', 20, 'cells'), 'Coarse foam pad', at=(0, 0, tz[2]+4))
A.part('tray-1', tray, 'Media tray', at=(0, 0, tz[2]), group='tray')
for i in (1, 0): A.part(f'tray-{3-i}', None, 'Media tray', like='tray-1', at=(0, 0, tz[i]-tz[2]), group='tray')
A.part('latch-front', lambda: latch().move(0, -R+1, 0), 'Pressing buckle', at=(0, 0, S+45), group='latch')
for n, z, a in (('right', -23, 90), ('back', 0, 180), ('left', -23, 270)): A.part(f'latch-{n}', None, 'Pressing buckle', like='latch-front', at=(0, 0, z), turn=a, group='latch')
def bucket_depth(V, a):
    # The plain wall gets a soft shadow from the band above it, and none from the corner feet that hide it.
    k = body_w(V[:, 2])/D.body_w_top; Q = V.copy(); Q[:, :2] /= k[:, None]; d = sd_superellipse(Q, D.body_w_top, D.body_w_top, P3)*k
    wall = (np.abs(d) < 1.4) & (V[:, 2] < S-86); inner = (np.abs(d+3.5) < 1.3) & (V[:, 2] < S-1) & (V[:, 2] > 8)
    a = np.where(wall, np.clip(.80 + .20*(S-88-V[:, 2])/30, .8, 1), a); return np.where(inner, .50 + .45*(V[:, 2]/S)**1.5, a)
A.part('bucket', lambda: bucket() + sum((foot(q) for q in range(4)), Shape()), 'Canister body', depth=bucket_depth)

A.stack('Z', ['valve-block', 'primer', 'pump-head', [['uv-lamp', 'quartz-tube'], ['bush-top', 'shaft', 'rotor', 'bush-bottom', 'cover-gasket', 'rotor-cover']], 'head-seal', 'tray-lid', 'floss-pad', 'foam-pad', 'tray-1', 'tray-2', 'tray-3', 'bucket'],
        'bucket', gap=20, gaps={'cover-gasket': 9, 'bush-top': 8, 'bush-bottom': 9, 'head-seal': 24, 'floss-pad': 14, 'foam-pad': 14, 'primer': 16})
for n, ax in (('front', '-Y'), ('right', '+X'), ('back', '+Y'), ('left', '-X')): A.slide(f'latch-{n}', ax, 95)
if __name__ == '__main__': run(A)

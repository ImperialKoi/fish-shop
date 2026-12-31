"""Living things for the cutaway scene, drawn like natural-history plates: simple solid forms, ink for the detail.
Every generator returns a Shape standing on z=0, in millimetres, at the size of a real frag or colony.
Coral orange is reserved for buttons on the website, so no coral here uses it."""
from rfm import *
from rfm import _ring_faces

MATERIALS.update({
    'sand': dict(color='#E6DAC0', rough=.95), 'rock': dict(color='#8E8490', rough=.95), 'rock-pink': dict(color='#B07C9C', rough=.95),
    'acro-blue': dict(color='#4F6FD6', rough=.7), 'acro-blue-tip': dict(color='#C3B8FF', rough=.6), 'acro-green': dict(color='#3E9E78', rough=.7), 'acro-green-tip': dict(color='#BDF08A', rough=.6),
    'acro-plum': dict(color='#8A4C9E', rough=.7), 'acro-plum-tip': dict(color='#F0A6D8', rough=.6), 'monti': dict(color='#B8325E', rough=.75), 'monti-rim': dict(color='#F3A9BE', rough=.6),
    'monti-green': dict(color='#4DA36B', rough=.75), 'monti-green-rim': dict(color='#C9F0A0', rough=.6), 'brain': dict(color='#5FA957', rough=.7), 'brain-valley': dict(color='#2F7A6B', rough=.7),
    'zoa-rim': dict(color='#E9B33C', rough=.6), 'zoa-disc': dict(color='#C4366F', rough=.6), 'zoa-eye': dict(color='#3FC0A2', rough=.5), 'torch-stem': dict(color='#8C9A6A', rough=.8),
    'torch': dict(color='#5C9E5A', rough=.5), 'torch-tip': dict(color='#D9F26B', rough=.4), 'anemone': dict(color='#A7805F', rough=.5), 'anemone-tip': dict(color='#E98BB4', rough=.4),
    'fan': dict(color='#7D4AA8', rough=.8), 'shroom': dict(color='#3F6FB8', rough=.6), 'shroom-rim': dict(color='#7FC6E8', rough=.5), 'brain-red': dict(color='#A8405C', rough=.7), 'clam-shell': dict(color='#E4DCCB', rough=.8), 'clam-mantle': dict(color='#1E7FC4', rough=.4), 'clam-spot': dict(color='#7DE3F0', rough=.4),
    'leather': dict(color='#C79A52', rough=.7), 'leather-polyp': dict(color='#F3E3A6', rough=.6), 'bubble': dict(color='#BFE0CF', rough=.25), 'bubble-base': dict(color='#7FA68F', rough=.6), 'nest': dict(color='#D9709F', rough=.7), 'nest-tip': dict(color='#FBD3E4', rough=.6),
    'gorgon': dict(color='#A3203F', rough=.8), 'torch-gold': dict(color='#B98A2C', rough=.5), 'torch-gold-tip': dict(color='#FFF0A3', rough=.4), 'chalice': dict(color='#5B3B8C', rough=.7), 'chalice-eye': dict(color='#F2D64B', rough=.5), 'chalice-rim': dict(color='#C6A4F2', rough=.6),
    'regal': dict(color='#2B5FD9', rough=.4), 'regal-dark': dict(color='#141B3C', rough=.4), 'gramma': dict(color='#8A3FC4', rough=.4),
    'clown': dict(color='#F28C1C', rough=.45), 'fish-white': dict(color='#F6F7F4', rough=.45), 'fish-black': dict(color='#1B1D24', rough=.45), 'tang': dict(color='#FFD21F', rough=.45), 'chromis': dict(color='#58B8C9', rough=.4),
})

def _tip(P, r, mat, tip, m=6, tipfrac=.22):
    """A branch with a rounded, paler growing tip."""
    P = np.asarray(P, float); n = len(P); k = max(2, int(round(n*(1-tipfrac)))); R = np.interp(np.linspace(0, 1, n), [0, .8, .95, 1], [r, r*.72, r*.52, r*.16])
    return tube(P[:k], 0, mat, m=m, radii=R[:k], caps=False) + tube(P[k-1:], 0, tip, m=m, radii=R[k-1:], caps=False) + _cap(P[-1], P[-1]-P[-2], R[-1], tip, m)

def _cap(p, d, r, mat, m):
    d = Vector(d).normalized(); q = Vector((0, 0, 1)).rotation_difference(d).to_matrix().to_4x4(); return lathe([(r, 0), (0, r*.8)], mat, r=0, n=m, lines=False).xf(Matrix.Translation(Vector(p)) @ q)

def acropora(size=110, mat='acro-blue', tip='acro-blue-tip', seed=1, mains=7, spread=.85, r=5.2):
    """Staghorn: branches that fork and turn upward."""
    g = np.random.default_rng(seed); s = lathe([(0, 0), (size*.17, 0), (size*.15, 5), (size*.07, 11), (0, 12)], mat, r=2, n=14, lines=False)
    def grow(p, d, L, rad, lvl):
        nonlocal s; n = 6 if lvl == 0 else 5; P = [p]; d = d/np.linalg.norm(d)
        for i in range(n-1): d = d + np.array([*g.normal(0, .10, 2), .13]); d /= np.linalg.norm(d); P.append(P[-1] + d*L/(n-1))
        s += _tip(P, rad, mat, tip, m=6 if lvl == 0 else 5, tipfrac=.2 if lvl == 0 else .34)
        if lvl < 2:
            for i in sorted(g.choice(np.arange(2, n-1), size=min(3-lvl, n-3), replace=False)):
                side = np.cross(d, g.normal(0, 1, 3)); side /= np.linalg.norm(side); grow(P[i], d*.55 + side*.75 + np.array([0, 0, .25]), L*g.uniform(.45, .62), rad*.74, lvl+1)
    for k in range(mains):
        a = TAU*k/mains + g.uniform(-.2, .2); e = g.uniform(.35, 1.0)*spread if k else .05
        grow(np.array([math.cos(a)*size*.06, math.sin(a)*size*.06, 6.]), np.array([math.cos(a)*e, math.sin(a)*e, 1.]), size*g.uniform(.75, .98), r, 0)
    return s

def table_acropora(R=120, mat='acro-plum', tip='acro-plum-tip', seed=3, n=120):
    """A flat table on a short stalk, bristling with upright branchlets."""
    g = np.random.default_rng(seed); O = np.array([(R*(1+.09*math.sin(3*t+1)+.05*math.sin(7*t))*math.cos(t), R*.86*(1+.09*math.sin(3*t+1)+.05*math.sin(7*t))*math.sin(t)) for t in np.arange(56)/56*TAU])
    s = lathe([(0, 0), (R*.20, 0), (R*.13, 16), (R*.17, 32), (R*.55, 44), (0, 46)], mat, r=6, n=18, lines=False) + wrap(O, [(R*.60, 38), (4, 45), (0, 48), (3, 51), (R*.60, 50)], mat, r=[0, 0, 2, 0, 0], seg=2, cap0=True, cap1=True)
    for i in range(n):
        q = math.sqrt((i+.5)/n); a = i*2.39996; b = O[int((a % TAU)/TAU*56) % 56]*q*.95; lean = q*.7; h = g.uniform(11, 19)*(1-.25*q)
        s += _tip([(b[0]+math.cos(a)*lean*h*t, b[1]+math.sin(a)*lean*h*t, 49+h*t) for t in np.linspace(0, 1, 4)], g.uniform(2.3, 3.1), mat, tip, m=5, tipfrac=.4)
    return s

def plate_coral(R=95, mat='monti', rim='monti-rim', seed=5, turns=1.55):
    """Montipora capricornis: thin scrolling plates with a pale growing rim."""
    g = np.random.default_rng(seed); s = Shape(); nu, nr = 64, 7
    def layer(R, z0, turns, phase, tilt):
        u = np.linspace(0, turns*TAU, nu); grow = np.interp(u, [0, turns*TAU*.35, turns*TAU], [.35, .9, 1.0]); r = np.linspace(.06, 1, nr); T = []
        for j, q in enumerate(r):
            rad = R*q*grow*(1+.06*np.sin(5*u+phase)); z = z0 + R*(.10*q + .24*q**2.2) + R*.075*q**2*np.sin(6*u+phase*2) + u/TAU*R*.20; T.append(np.c_[rad*np.cos(u+phase), rad*np.sin(u+phase)*.92, z + tilt*rad*np.cos(u+phase)])
        T = np.array(T); th = 2.3; V = np.vstack([T.reshape(-1, 3), T.reshape(-1, 3)-[0, 0, th]]); k = nr*nu; F, M = [], []
        for j in range(nr-1):
            for i in range(nu-1):
                a, b, c, d = j*nu+i, (j+1)*nu+i, (j+1)*nu+i+1, j*nu+i+1; F += [(a, b, c, d), (k+a, k+d, k+c, k+b)]; M += [rim if j == nr-2 else mat]*2
        e = (nr-1)*nu
        for i in range(nu-1): F.append((e+i, k+e+i, k+e+i+1, e+i+1)); M.append(rim)
        for i in (0, nu-1):
            for j in range(nr-1): a, b = j*nu+i, (j+1)*nu+i; F.append((a, k+a, k+b, b) if i == 0 else (a, b, k+b, k+a)); M.append(mat)
        p = Shape(); p.v = V; p.f = F; p.m = M; p.line(T[-1] + [0, 0, .2])
        for j in (3, 5): p.line(T[j] + [0, 0, .35], fine=True)
        return p
    return lathe([(0, 0), (R*.24, 0), (R*.10, R*.10), (R*.16, R*.22), (0, R*.24)], mat, r=4, n=16, lines=False) + layer(R, R*.10, turns, 0, .04) + layer(R*.66, R*.34, turns*.85, 2.1, -.05)

def brain_coral(R=62, mat='brain', seed=2, cell=11.0):
    """A smooth dome; the maze is pure ink (Truchet arcs dropped onto the surface)."""
    g = np.random.default_rng(seed); H = lambda q: R*.92*np.sqrt(np.clip(1-np.abs(q)**2.6, 0, 1))      # height of the dome at radius fraction q
    s = lathe([(0, 0), (R*.82, 0)] + [(R*q, max(H(q), 0)+0) for q in (1.0, .99, .96, .9, .8, .66, .5, .32, .15)] + [(0, H(0))], mat, r=0, n=36, lines=False)
    k = int(R*1.35/cell)+1
    for i in range(-k, k):
        for j in range(-k, k):
            flip = g.random() < .5
            for (cx, cy), a0 in ((((0, 0), 0), ((1, 1), 180)) if flip else (((1, 0), 90), ((0, 1), 270))):
                t = np.radians(np.linspace(a0, a0+90, 6)); x = (i+cx+.5*np.cos(t))*cell; y = (j+cy+.5*np.sin(t))*cell; q = np.hypot(x, y)/(R*1.30)
                if q.max() > .98: continue
                a = np.arctan2(y, x); w = np.sin(np.clip(q, 0, 1)*math.pi/2)**.92; s.line(np.c_[R*w*np.cos(a), R*w*np.sin(a), H(w)+.35], fine=True)
    return s

def zoanthids(n=24, spread=46, seed=4, r=8.5):
    """A mat of button polyps: striped skirt, contrasting disc, bright eye."""
    g = np.random.default_rng(seed); s = Shape(); pts = []
    for i in range(400):
        p = g.normal(0, spread*.5, 2)
        if np.hypot(*p) < spread and all(np.hypot(*(p-q)) > r*1.75 for q in pts): pts.append(p)
        if len(pts) == n: break
    for x, y in pts:
        k = g.uniform(.8, 1.15); h = g.uniform(6, 12); q = r*k; t = lathe([(q*.34, 0), (q*.30, h*.6), (q*.62, h), (q*1.0, h+1.0)], 'zoa-disc', r=0, n=14, lines=False)
        t += lathe([(q*1.0, h+1.0), (q*1.02, h+1.8), (q*.66, h+1.3)], 'zoa-rim', r=0, n=14, lines=False) + lathe([(q*.66, h+1.3), (q*.24, h+.9)], 'zoa-disc', r=0, n=14, lines=False) + lathe([(q*.24, h+.9), (0, h+1.5)], 'zoa-eye', r=0, n=14, lines=False)
        for a in np.arange(14)/14*TAU: t.line([(q*.70*math.cos(a), q*.70*math.sin(a), h+1.6), (q*.98*math.cos(a), q*.98*math.sin(a), h+2.0)], fine=True)
        t.line(flat(circle(q*.66, 20), h+1.55), closed=True, fine=True); s += t.rot('X', float(g.uniform(-16, 16))).rot('Y', float(g.uniform(-16, 16))).move(x, y, 0)
    return s

def _tentacle(p, d, L, r, mat, tip, g, m=5, ball=1.45, droop=.05):
    P = [np.array(p, float)]; d = np.array(d, float); d /= np.linalg.norm(d)
    for i in range(4): d = d + np.array([*g.normal(0, .16, 2), .10-droop*i]); d /= np.linalg.norm(d); P.append(P[-1]+d*L/4)
    P = P[:1] + P[2:]; s = tube(P, 0, mat, m=m, radii=np.array([1, .86, .8, .78])*r, caps=False); b = r*ball
    q = Vector((0, 0, 1)).rotation_difference(Vector(d)).to_matrix().to_4x4()
    return s + lathe([(0, -b*.9), (b*.92, -b*.35), (b*.86, b*.45), (0, b)], tip, r=0, n=7, lines=False).xf(Matrix.Translation(Vector(P[-1]+d*b*.6)) @ q)

def torch_coral(heads=4, seed=6, L=30, mat='torch', tip='torch-tip'):
    """Euphyllia: branching skeleton, each head a burst of tentacles with bright bulbs."""
    g = np.random.default_rng(seed); s = Shape()
    for k in range(heads):
        a = TAU*k/heads + .4; o = np.array([math.cos(a)*26, math.sin(a)*20, 26+6*math.sin(k*2.1)]) if heads > 1 else np.array([0, 0, 26.])
        s += tube([(o[0]*.2, o[1]*.2, 0), (o[0]*.55, o[1]*.55, 10), (o[0]*.92, o[1]*.92, 20), tuple(o)], 0, 'torch-stem', m=9, radii=[8, 7.5, 9.5, 11], caps=False)
        n = 21
        for i in range(n):
            q = math.sqrt((i+.5)/n); b = i*2.39996; s += _tentacle(o+[math.cos(b)*q*9, math.sin(b)*q*9, -1], (math.cos(b)*q*1.15, math.sin(b)*q*1.15, 1.1-q*.6), L*g.uniform(.8, 1.05), 2.5, mat, tip, g)
    return s

def anemone(R=34, n=64, L=62, seed=8):
    g = np.random.default_rng(seed); s = lathe([(R*.55, 0), (R*.62, 14), (R*1.0, 26), (0, 30)], 'anemone', r=3, n=20, lines=False)
    for i in range(n):
        q = math.sqrt((i+.5)/n); b = i*2.39996; s += _tentacle((math.cos(b)*q*R*.95, math.sin(b)*q*R*.95, 27), (math.cos(b)*q*1.25, math.sin(b)*q*1.25, 1.05-q*.55), L*g.uniform(.75, 1.05), 3.2, 'anemone', 'anemone-tip', g, ball=1.35, droop=.075)
    return s

def sea_fan(H=170, seed=9, mat='fan'):
    """Gorgonian: one flat, finely forked fan."""
    g = np.random.default_rng(seed); s = lathe([(0, 0), (9, 0), (4, 7), (0, 8)], mat, r=1.5, n=12, lines=False)
    def grow(x, z, a, L, r, lvl):
        nonlocal s; P = [(x, 0, z)]
        for i in range(4): a += g.normal(0, .05) - a*.05; x += math.sin(a)*L/4; z += math.cos(a)*L/4; P.append((x, math.sin(x*.05)*4, z))
        s += tube(P, 0, mat, m=5, radii=np.linspace(r, r*.78, 5), caps=lvl == 6, lines=False).noline()
        if lvl < 6:
            for sg in (-1, 1):
                if lvl < 3 or g.random() < .80: grow(x, z, a + sg*g.uniform(.20, .42), L*g.uniform(.74, .92), max(r*.74, 1.0), lvl+1)
    grow(0, 5, 0, H*.24, 4.6, 0); return s

def leather_coral(R=52, H=58, seed=15, n=230):
    """Toadstool leather: a stout stalk under a folded cap, furred with small polyps."""
    g = np.random.default_rng(seed); m, nr = 40, 7; t = np.arange(m)/m*TAU; ph = g.uniform(0, TAU); s = Shape(); fold = lambda q: q**3*(.17*np.sin(3*t+ph) + .10*np.sin(5*t+ph*2))
    rows = [(q, R*q*(1+.05*np.sin(4*t+ph)*q), H + R*.10*(1-q**2) + R*fold(q) - R*.10*q**4) for q in np.linspace(.08, 1, nr)]; V = [np.c_[r*np.cos(t), r*np.sin(t), z] for _, r, z in rows]
    under = [(1.0, -4.5), (.72, -11), (.40, -18)]; e = rows[-1]; V += [np.c_[e[1]*k*np.cos(t), e[1]*k*np.sin(t), (e[2]-H)*k**2 + H + dz] for k, dz in under]; k = len(V); s.v = np.vstack(V)
    s.f = [f for j in range(k-1) for f in _ring_faces((j+1)*m, j*m, m)] + [tuple(range(m))]; s.m = ['leather']*len(s.f); s.line(np.c_[e[1]*np.cos(t), e[1]*np.sin(t), e[2]+.2], closed=True)
    s += lathe([(0, 0), (R*.46, 0), (R*.33, H*.25), (R*.31, H*.6), (R*.42, H*.86), (0, H*.88)], 'leather', r=5, n=20, lines=False)
    for i in range(n):
        q = math.sqrt((i+.5)/n)*.97; a = i*2.39996; j = int((a % TAU)/TAU*m) % m; x = q*(nr-1)/.92-.08*(nr-1)/.92; j0 = int(np.clip(x, 0, nr-2)); u = np.clip(x-j0, 0, 1); p = V[j0][j]*(1-u) + V[j0+1][j]*u; d = np.array([math.cos(a)*q*.8, math.sin(a)*q*.8, 1.]); L = g.uniform(5, 8.5)
        s += tube([p-d*1.2, p+d*L*.7], 0, 'leather', m=4, radii=[1.0, .8], caps=False) + _cap(p+d*L*.66, d, 1.75, 'leather-polyp', 5)
    return s

def bubble_coral(R=34, n=46, seed=19):
    """Plerogyra: a clump of pearly, water-filled bubbles."""
    g = np.random.default_rng(seed); s = lathe([(0, 0), (R*.5, 0), (R*.72, R*.4), (0, R*.6)], 'bubble-base', r=4, n=18, lines=False)
    for i in range(n):
        z = 1-(i+.5)/n*1.05; a = i*2.39996; q = math.sqrt(max(0, 1-z*z)); r = R*g.uniform(.19, .29); c = np.array([math.cos(a)*q*R*.88, math.sin(a)*q*R*.88, R*.45+z*R*.55])
        s += lathe([(r*math.sin(k), -r*math.cos(k)) for k in np.linspace(0, math.pi, 7)], 'bubble', r=0, n=10, lines=False).move(*c)
    return s

def chalice(R=52, seed=27, n=17):
    """Chalice coral: a thin plate that follows the rock, set with bright eyes."""
    g = np.random.default_rng(seed); m = 44; t = np.arange(m)/m*TAU; ph = g.uniform(0, TAU, 3); O = R*(1+.10*np.sin(2*t+ph[0])+.07*np.sin(5*t+ph[1])+.04*np.sin(9*t+ph[2])); rows = [(.02, 5.5), (.35, 5.0), (.7, 5.8), (.93, 8.2), (1.0, 9.5), (1.0, 6.6), (.6, 1.0)]
    s = Shape(); V = [np.c_[O*q*np.cos(t), O*q*np.sin(t)*.9, z + .9*np.sin(6*t+ph[1])*q**3] for q, z in rows]; s.v = np.vstack(V); s.f = []; s.m = []
    for j in range(len(rows)-1): s.f += _ring_faces((j+1)*m, j*m, m); s.m += ['chalice-rim' if j in (3, 4) else 'chalice']*m
    s.f.append(tuple(range(m))); s.m.append('chalice'); s.line(V[4]+[0, 0, .2], closed=True); s.line(V[2]+[0, 0, .3], closed=True, fine=True)
    for i in range(n):
        q = math.sqrt((i+.6)/n)*.80; a = i*2.39996+ph[0]; j = int((a % TAU)/TAU*m) % m; p = np.array([O[j]*q*math.cos(a), O[j]*q*math.sin(a)*.9, np.interp(q, [.35, .7, .93], [5, 5.8, 8.2])]); r = g.uniform(3.0, 4.4)
        s += lathe([(r*1.25, -.6), (r, 1.4), (0, 2.6)], 'chalice-eye', r=0, n=10, lines=False).move(*p)
    return s

def giant_clam(L=88):
    """Tridacna: two fluted shells and an electric mantle."""
    s = Shape(); u = np.linspace(-1, 1, 41); wav = lambda t: np.cos(t*math.pi*3.5)
    edge = lambda side, k: np.c_[u*L/2*(1-.02*k), side*(4 + 13*k*(1-np.abs(u)**2.5) + 5*k*wav(u)*(1-u**2)), 30 + 9*(1-u**2) + 5.5*k*wav(u)*(1-u**4)]
    for side in (-1, 1):
        rows = []
        for t in np.linspace(0, 1, 7): f = math.sin(t*math.pi/2); e = edge(side, 1); base = np.c_[u*L*.30, np.full(41, side*2.), np.zeros(41)]; b = base*(1-t) + e*t; b[:, 1] += side*13*math.sin(t*math.pi)*(1-u**2)**.5; b[:, 2] = e[:, 2]*t**1.15; rows.append(b)
        T = np.array(rows); V = np.vstack([T.reshape(-1, 3), (T - np.array([0, side*2.2, 0])).reshape(-1, 3)]); k = 7*41; F = []
        for j in range(6):
            for i in range(40): a, b, c, d = j*41+i, j*41+i+1, (j+1)*41+i+1, (j+1)*41+i; q = (a, b, c, d) if side < 0 else (a, d, c, b); F += [q, tuple(k+x for x in q[::-1])]
        for i in range(40): a, b = 6*41+i, 6*41+i+1; F.append((a, b, k+b, k+a) if side < 0 else (a, k+a, k+b, b))
        s.add(V, F, 'clam-shell'); s.line(T[-1] + [0, 0, .3])
        for i in range(3, 40, 6): s.line(T[1:, i] + np.array([0, side*.4, .1]), fine=True)
        m0, m1 = edge(side, .12), edge(side, .97); M = np.array([m0*(1-t) + m1*t + [0, 0, 3.4*math.sin(t*math.pi)-1.2] for t in np.linspace(0, 1, 5)]); V = np.vstack([M.reshape(-1, 3), (M-[0, 0, 2]).reshape(-1, 3)]); k = 5*41; F = []; mt = []
        for j in range(4):
            for i in range(40): a, b, c, d = j*41+i, j*41+i+1, (j+1)*41+i+1, (j+1)*41+i; q = (a, d, c, b) if side < 0 else (a, b, c, d); F += [q, tuple(k+x for x in q[::-1])]
        s.add(V, F, 'clam-mantle')
        for i in range(2, 40, 3): p = M[2 if i % 2 else 3, i]; s += lathe([(1.7, 0), (0, .9)], 'clam-spot', r=0, n=7, lines=False).move(p[0], p[1], p[2]+.2)
    return s

# ---------------------------------------------------------------- fish, nose towards +X, centred on the origin
def _fish(L, top, bot, wide, bands, n=30, m=18):
    """top/bot/wide are (position along body 0..1, fraction of L) tables; bands is [(end position, material)]."""
    u = np.linspace(0, 1, n); ip = lambda T: np.interp(u, *zip(*T)); T, B, Wd = ip(top), ip(bot), ip(wide); a = np.arange(m)/m*TAU; V = []; F = []; M = []
    for i in range(n):
        c, h, w = (T[i]+B[i])/2, (T[i]-B[i])/2, Wd[i]; V.append(np.c_[np.full(m, (.5-u[i])*L), np.sin(a)*w*L*np.abs(np.cos(a))**.0, (c + np.cos(a)*h)*L])
    for i in range(n-1):
        mat = next(k for e, k in bands if (u[i]+u[i+1])/2 <= e); f = _ring_faces(i*m, (i+1)*m, m); F += f; M += [mat]*m
    s = Shape(); s.v = np.vstack(V); s.f = F + [tuple(range(m))[::-1], tuple((n-1)*m+i for i in range(m))]; s.m = M + [bands[0][1], bands[-1][1]]
    for e, k in bands[:-1]:   # an ink line at every colour change
        t = np.array([np.interp(e, u, q) for q in (T, B, Wd)]); c, h = (t[0]+t[1])/2, (t[0]-t[1])/2; s.line(np.c_[np.full(m, (.5-e)*L), np.sin(a)*t[2]*L*1.015, (c+np.cos(a)*h*1.015)*L], closed=True)
    return s

def _fin(pts, mat, L, rays=(), th=.012, edge=None):
    """A thin plate in the XZ plane. rays are lines from inner to outer edge."""
    P = np.array(pts, float)*L; q = smooth_path(np.c_[P[:, :2], np.zeros(len(P))], 3, closed=True)[:, :2]; s = plate(q[:-1] if np.allclose(q[0], q[-1]) else q, [], -th*L/2, th*L/2, mat, bevel=0).rot('X', 90)      # fins have no corners
    for a, b in rays: s.line([(a[0]*L, -th*L*.7, a[1]*L), (b[0]*L, -th*L*.7, b[1]*L)], fine=True); s.line([(a[0]*L, th*L*.7, a[1]*L), (b[0]*L, th*L*.7, b[1]*L)], fine=True)
    return s

def _eyes(L, x, z, y, r):
    e = lathe([(r, 0), (r*.8, r*.45), (0, r*.6)], 'fish-white', r=0, n=12, lines=False) + lathe([(r*.62, r*.42), (0, r*.78)], 'fish-black', r=0, n=10, lines=False); e.line(flat(circle(r, 14), .1), closed=True)
    return e.rot('X', 90).move(x*L, -y*L, z*L) + e.rot('X', -90).move(x*L, y*L, z*L)

def clownfish(L=72):
    B = [(.24, 'clown'), (.265, 'fish-black'), (.335, 'fish-white'), (.36, 'fish-black'), (.56, 'clown'), (.58, 'fish-black'), (.66, 'fish-white'), (.68, 'fish-black'), (.89, 'clown'), (.905, 'fish-black'), (.95, 'fish-white'), (.965, 'fish-black'), (1, 'clown')]
    s = _fish(L, [(0, .015), (.06, .07), (.2, .155), (.4, .21), (.6, .19), (.8, .11), (.92, .075), (1, .08)], [(0, -.015), (.06, -.05), (.2, -.12), (.4, -.17), (.6, -.155), (.8, -.09), (.92, -.065), (1, -.07)], [(0, .012), (.1, .055), (.3, .095), (.5, .09), (.75, .05), (1, .018)], B)
    s += _fin([(.24, .13), (.18, .24), (.06, .28), (-.02, .235), (-.10, .27), (-.20, .25), (-.27, .15), (-.25, .10), (0, .17)], 'clown', L, [((.10, .19), (.09, .265)), ((.02, .19), (.0, .24)), ((-.10, .16), (-.11, .255)), ((-.18, .13), (-.19, .235))])
    s += _fin([(-.10, -.13), (-.24, -.07), (-.29, -.13), (-.23, -.23), (-.13, -.22)], 'clown', L, [((-.16, -.12), (-.17, -.21)), ((-.21, -.10), (-.23, -.20))]) + _fin([(.16, -.12), (.08, -.15), (.03, -.25), (.10, -.26), (.17, -.19)], 'clown', L, [((.12, -.15), (.09, -.24))])
    s += _fin([(-.48, .075), (-.56, .13), (-.66, .11), (-.70, 0), (-.66, -.10), (-.56, -.12), (-.48, -.065)], 'clown', L, [((-.5, .03), (-.66, .06)), ((-.5, 0), (-.68, 0)), ((-.5, -.03), (-.66, -.055))])
    pec = _fin([(0, .03), (-.07, .09), (-.17, .08), (-.20, 0), (-.14, -.06), (-.05, -.05)], 'clown', L, [((-.03, .02), (-.16, .05)), ((-.03, 0), (-.18, 0))])
    return s + pec.rot('Z', -32).move(.10*L, -.09*L, -.02*L) + pec.rot('Z', 32).move(.10*L, .09*L, -.02*L) + _eyes(L, .375, .055, .062, .030*L)

def yellow_tang(L=118):
    s = _fish(L, [(0, .02), (.05, .035), (.13, .10), (.28, .245), (.5, .285), (.72, .20), (.88, .06), (1, .045)], [(0, -.02), (.05, -.04), (.13, -.10), (.28, -.23), (.5, -.265), (.72, -.185), (.88, -.055), (1, -.04)], [(0, .012), (.12, .035), (.35, .062), (.6, .05), (.9, .018), (1, .012)], [(1, 'tang')])
    s += _fin([(.27, .18), (.22, .33), (.08, .41), (-.10, .425), (-.27, .38), (-.36, .25), (-.34, .10), (-.2, .20), (0, .27)], 'tang', L, [((x, .29-abs(x)*.25), (x-.02, .40-abs(x+.05)*.18)) for x in (.14, .06, -.02, -.10, -.18, -.25)])
    s += _fin([(.10, -.24), (-.04, -.36), (-.18, -.38), (-.31, -.31), (-.36, -.18), (-.33, -.08), (-.15, -.20)], 'tang', L, [((x, -.24+abs(x)*.2), (x-.02, -.355+abs(x+.1)*.2)) for x in (-.04, -.12, -.20, -.27)])
    s += _fin([(-.48, .045), (-.58, .15), (-.66, .19), (-.62, .06), (-.62, -.05), (-.66, -.18), (-.58, -.14), (-.48, -.04)], 'tang', L, [((-.5, .02), (-.61, .10)), ((-.5, -.02), (-.61, -.09))])
    pec = _fin([(0, .03), (-.08, .08), (-.17, .05), (-.13, -.03), (-.04, -.04)], 'tang', L, [((-.03, .01), (-.15, .035))])
    return s + pec.rot('Z', -30).move(.13*L, -.055*L, 0) + pec.rot('Z', 30).move(.13*L, .055*L, 0) + _eyes(L, .335, .06, .038, .022*L)

def chromis(L=46):
    s = _fish(L, [(0, .02), (.12, .10), (.35, .19), (.6, .16), (.85, .06), (1, .05)], [(0, -.02), (.12, -.09), (.35, -.17), (.6, -.14), (.85, -.055), (1, -.045)], [(0, .012), (.3, .075), (.6, .055), (1, .014)], [(1, 'chromis')], n=16, m=12)
    s += _fin([(.18, .16), (.0, .29), (-.2, .24), (-.28, .10), (0, .15)], 'chromis', L) + _fin([(-.06, -.14), (-.2, -.25), (-.3, -.08)], 'chromis', L) + _fin([(-.48, .04), (-.72, .20), (-.60, 0), (-.72, -.19), (-.48, -.04)], 'chromis', L)
    return s + _eyes(L, .36, .04, .042, .032*L)

def regal_tang(L=104):
    """Paracanthurus: royal blue, a dark palette mark, a yellow tail."""
    n, m = 44, 28; s = _fish(L, [(0, .02), (.05, .05), (.14, .12), (.32, .205), (.55, .215), (.76, .145), (.9, .055), (1, .045)], [(0, -.02), (.05, -.045), (.14, -.11), (.32, -.185), (.55, -.195), (.76, -.13), (.9, -.05), (1, -.04)], [(0, .012), (.12, .04), (.35, .068), (.6, .055), (.9, .02), (1, .013)], [(1, 'regal')], n=n, m=m)
    def tone(u, v):      # u along the body, v from belly (-1) to back (1)
        back = v > .42 - .10*math.sin(u*6) and .17 < u < .93; loop = .17 < u < .30 and v > 1.15-(u-.17)*9 or .58 < u < .93 and v > -.20-(.93-u)*.3; hole = ((u-.42)/.17)**2 + ((v-.10)/.34)**2 < 1
        return 'regal-dark' if (back or loop) and not hole else 'tang' if u > .955 else 'regal'
    for i, q in enumerate(s.f[:(n-1)*m]): c = s.v[list(q)].mean(0); u = .5-c[0]/L; k = i//m; top, bot = s.v[k*m:(k+1)*m, 2].max(), s.v[k*m:(k+1)*m, 2].min(); s.m[i] = tone(u, (c[2]-(top+bot)/2)/((top-bot)/2+1e-9))
    s += _fin([(.24, .15), (.18, .245), (.04, .275), (-.14, .27), (-.31, .22), (-.38, .12), (-.2, .13), (0, .19)], 'regal-dark', L, [((x, .19-abs(x)*.15), (x-.02, .262-abs(x+.05)*.10)) for x in (.10, .02, -.06, -.14, -.22, -.30)])
    s += _fin([(.02, -.18), (-.06, -.245), (-.20, -.25), (-.33, -.20), (-.38, -.10), (-.2, -.12)], 'regal', L, [((x, -.17+abs(x)*.12), (x-.02, -.235+abs(x+.1)*.1)) for x in (-.08, -.16, -.24, -.31)])
    s += _fin([(-.48, .045), (-.56, .12), (-.70, .17), (-.63, .06), (-.63, -.05), (-.70, -.16), (-.56, -.11), (-.48, -.04)], 'tang', L, [((-.5, .02), (-.63, .10)), ((-.5, -.02), (-.63, -.09))])
    pec = _fin([(0, .03), (-.07, .075), (-.15, .05), (-.12, -.025), (-.04, -.035)], 'tang', L, [((-.03, .01), (-.13, .032))])
    return s + pec.rot('Z', -30).move(.15*L, -.062*L, -.01*L) + pec.rot('Z', 30).move(.15*L, .062*L, -.01*L) + _eyes(L, .36, .05, .042, .024*L)

def royal_gramma(L=52):
    """Half violet, half yellow, with a soft join."""
    s = _fish(L, [(0, .02), (.08, .08), (.3, .155), (.55, .145), (.82, .08), (1, .065)], [(0, -.02), (.08, -.07), (.3, -.14), (.55, -.13), (.82, -.07), (1, -.055)], [(0, .012), (.25, .075), (.6, .055), (1, .014)], [(.46, 'gramma'), (1, 'tang')], n=20, m=14)
    s += _fin([(.22, .13), (.14, .24), (0, .25), (0, .14)], 'gramma', L) + _fin([(0, .14), (0, .25), (-.2, .24), (-.32, .16), (-.3, .08)], 'tang', L) + _fin([(-.02, -.12), (-.14, -.21), (-.28, -.18), (-.3, -.07)], 'tang', L) + _fin([(-.48, .05), (-.62, .13), (-.70, .06), (-.70, -.05), (-.62, -.12), (-.48, -.045)], 'tang', L) + _fin([(.12, -.12), (.04, -.24), (-.02, -.25), (.05, -.13)], 'gramma', L)
    return s + _eyes(L, .37, .035, .044, .030*L)

# ---------------------------------------------------------------- rock and sand
def _noise(P, f, seed):
    g = np.random.default_rng(seed); out = np.zeros(len(P))
    for k in range(5): d = g.normal(0, 1, 3); d /= np.linalg.norm(d); out += np.sin(P @ d * f*(1+.35*k) + g.uniform(0, TAU))/(1+.5*k)
    return out/2.6

def mushrooms(n=9, spread=34, seed=13, r=13, mat='shroom', rim='shroom-rim'):
    """Discosoma: soft ruffled discs lying against the rock."""
    g = np.random.default_rng(seed); s = Shape(); pts = []
    for _ in range(300):
        p = g.normal(0, spread*.55, 2)
        if np.hypot(*p) < spread and all(np.hypot(*(p-q)) > r*1.45 for q in pts): pts.append(p)
        if len(pts) == n: break
    for x, y in pts:
        q = r*g.uniform(.75, 1.15); m = 20; t = np.arange(m)/m*TAU; ph = g.uniform(0, TAU); d = Shape(); V = [(0, 0, 4.2)]; rows = [(.35, 4.0), (.72, 4.4), (1.0, 5.2), (1.04, 4.2), (.4, 1.0)]
        for f, z in rows: w = 1 + .07*np.sin(5*t+ph)*(f > .6); V += [(q*f*k*math.cos(a), q*f*k*math.sin(a), z + 1.3*math.sin(5*a+ph)*(f > .6)) for a, k in zip(t, np.broadcast_to(w, m))]
        F = [(0, 1+j, 1+(j+1) % m) for j in range(m)]; M = [mat]*m   # wound to face up
        for i in range(4): F += _ring_faces(1+(i+1)*m, 1+i*m, m); M += [rim if i in (1, 2) else mat]*m
        d.v = np.array(V, float); d.f = F; d.m = M
        for a in t[::2]: d.line([(q*.2*math.cos(a), q*.2*math.sin(a), 4.5), (q*.66*math.cos(a), q*.66*math.sin(a), 4.7)], fine=True)
        s += d.rot('X', float(g.uniform(-14, 14))).rot('Y', float(g.uniform(-14, 14))).move(x, y, 0)
    return s

def live_rock(blobs, seed=1, voxel=7.5, rough=7, holes=(), keep=.42, floor=0.0, caves=0):
    """Blended boulders. blobs = [(x, y, z, rx, ry, rz)]; holes are carved the same way."""
    def f(P):
        d = None
        for x, y, z, a, b, c in blobs: q = np.linalg.norm((P-[x, y, z])/np.array([a, b, c]), axis=1); e = (q-1)*min(a, b, c); d = e if d is None else smin(d, e, 26)
        for x, y, z, a, b, c in holes: q = np.linalg.norm((P-[x, y, z])/np.array([a, b, c]), axis=1); d = smax(d, -(q-1)*min(a, b, c), 14)
        d = d + rough*_noise(P, .055, seed) + rough*.45*_noise(P, .15, seed+9) + rough*.30*(np.abs(_noise(P, .23, seed+3))*2-.7)
        for c, r in carve: d = smax(d, -(np.linalg.norm((P-c)*[1, .8, 1.25], axis=1)-r), 5)
        return d
    carve = []; B = np.array(blobs); lo = (B[:, :3]-B[:, 3:]).min(0)-14; hi = (B[:, :3]+B[:, 3:]).max(0)+14; lo[2] = min(lo[2], floor-voxel*2)
    if caves:      # the pockets that make live rock look alive: mostly on the side that faces the viewer
        g = np.random.default_rng(seed+40); Q = g.uniform(lo, hi, (60000, 3)); Q = Q[np.abs(f(Q)) < 1.5]; n = sdf_grad(f, Q, 1.0); Q = Q[(n[:, 1] < -.15) | (n[:, 2] > .5)]; pick = []
        for q in Q:
            r = g.uniform(7, 17); r *= .8 if len(pick) > caves*.5 else 1
            if len(pick) < caves and all(np.linalg.norm(q-c) > (r+k)*1.5 for c, k in pick): pick.append((q, r))
        carve.extend(pick)
    s = sdf_mesh(f, lo, hi, voxel, 'rock', adaptivity=.05, keep=keep, project=2, clip=[(floor, 'below')], ink_clip=False); g = np.random.default_rng(seed)
    up = list(range(len(s.v))); key = {}
    def top(i):
        while up[i] != i: up[i] = up[up[i]]; i = up[i]
        return i
    for i, v in enumerate(s.v): up[i] = key.setdefault(tuple(np.round(v, 3)), i)
    for q in s.f:
        for a in q[1:]: up[top(a)] = top(q[0])
    r = [top(q[0]) for q in s.f]; big = max(set(r), key=r.count); s.f = [q for q, k in zip(s.f, r) if k == big]; s.m = ['rock']*len(s.f)
    # pits and pores, as an engraver would mark them
    F = [q for q in s.f if len(q) == 3]; T = s.v[np.array(F)]; N = np.cross(T[:, 1]-T[:, 0], T[:, 2]-T[:, 0]); A = np.linalg.norm(N, axis=1); N /= A[:, None]+1e-9
    for i in g.choice(len(F), size=int(90*(hi[0]-lo[0])/300), p=A/A.sum()):
        if N[i][2] < -.2: continue
        c = T[i].mean(0); u = np.cross(N[i], [0, 0, 1.]); u /= np.linalg.norm(u)+1e-9; w = np.cross(N[i], u); r = g.uniform(1.6, 4.6); k = np.linspace(0, g.uniform(3.4, 6.0), 9); s.line(on_surface(f, c + r*np.cos(k)[:, None]*u + r*.7*np.sin(k)[:, None]*w, lift=.7), fine=True)
    m = np.array([_noise(s.v[list(q)].mean(0)[None], .035, seed+4)[0] for q in s.f]); s.m = ['rock-pink' if v > .50 else 'rock' for v in m]; s.sdf = f
    return s

def sand_bed(w, d, h, seed=2, n=(44, 22)):
    x, y = np.linspace(-w/2, w/2, n[0]), np.linspace(-d/2, d/2, n[1]); X, Y = np.meshgrid(x, y, indexing='ij'); P = np.c_[X.ravel(), Y.ravel(), np.zeros(X.size)]
    Z = h + 6*_noise(P, .016, seed) + 1.6*_noise(P, .05, seed+1); V = np.c_[X.ravel(), Y.ravel(), Z]; nx, ny = n; F = [(i*ny+j, (i+1)*ny+j, (i+1)*ny+j+1, i*ny+j+1) for i in range(nx-1) for j in range(ny-1)]
    s = Shape().add(V, F, 'sand'); E = [[i*ny for i in range(nx)], [(nx-1)*ny+j for j in range(ny)], [i*ny+ny-1 for i in range(nx)][::-1], [j for j in range(ny)][::-1]]
    for e in E: t = V[e]; b = t*[1, 1, 0]; k = len(t); s.add(np.vstack([t, b]), [(i, k+i, k+i+1, i+1) for i in range(k-1)], 'sand'); s.line(t)
    s.add([(-w/2, -d/2, 0), (w/2, -d/2, 0), (w/2, d/2, 0), (-w/2, d/2, 0)], [(3, 2, 1, 0)], 'sand'); g = np.random.default_rng(seed)
    for _ in range(170):   # stipple
        a, b = g.uniform(-w/2+6, w/2-6), g.uniform(-d/2+4, d/2-4); z = np.interp(a, x, Z.reshape(nx, ny)[:, int(np.clip((b+d/2)/d*ny, 0, ny-1))]); s.line([(a, b, z+.8), (a+g.uniform(1.5, 3.4), b, z+.8)], fine=True)
    s.height = lambda a, b: float(Z.reshape(nx, ny)[int(np.clip((a+w/2)/w*(nx-1)+.5, 0, nx-1)), int(np.clip((b+d/2)/d*(ny-1)+.5, 0, ny-1))]); return s

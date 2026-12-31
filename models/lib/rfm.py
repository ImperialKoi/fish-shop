"""Reef Field Manual modelling toolkit (Blender 5.x, run headless).

Everything is modelled in millimetres: 1 Blender unit = 1 mm. The exporter scales to metres.
Z is up, X is right seen from the front, -Y faces the viewer.

Shapes are made from two ideas, so that every machine shares the same clean edges:
  outline  a closed 2D loop (circle, stadium, rounded box, superellipse ...)
  profile  a 2D section carried around that outline, with its corners rounded by `fillet`
Each builder returns a Shape: triangles to fill with colour, plus the ink lines a draughtsman would draw.
Lines sit on the un-rounded corners, a hair outside the surface, so they never flicker against it.
"""
import bpy, bmesh, math, json, os
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

TAU = math.tau
SHARP = math.radians(28)          # corners sharper than this get an ink line
LOD = float(os.environ.get('RFM_LOD', 1))   # below 1, everything is built coarser: used for the small copies inside the tank scene
def _n(n): return n if n <= 12 or LOD >= 1 else max(12, int(n*LOD)//2*2)
def _s(seg): return seg if LOD >= .7 else min(seg, 1)

# ---------------------------------------------------------------- palette
# kind: solid | clear | glow. Colours are sampled from the shop's own product photos.
MATERIALS = {
    'abs-white':    dict(color='#EEF0EE', rough=.32),
    'abs-black':    dict(color='#26292D', rough=.45),
    'abs-grey':     dict(color='#3F464D', rough=.42),
    'abs-light':    dict(color='#C9CFD1', rough=.42),
    'button-blue':  dict(color='#1F35B5', rough=.38),
    'rubber':       dict(color='#17191C', rough=.85),
    'slot':         dict(color='#0A0C10', rough=1),
    'silicone-red': dict(color='#D9492B', rough=.6),
    'silicone':     dict(color='#E9E4D2', rough=.55),
    'ferrite':      dict(color='#5A5D63', rough=.55),
    'ceramic':      dict(color='#F4EFDF', rough=.3),
    'steel':        dict(color='#B9C0C5', rough=.25, metal=1),
    'brass':        dict(color='#C99A3D', rough=.3, metal=1),
    'rotor-yellow': dict(color='#F5B400', rough=.42),
    'rotor-blue':   dict(color='#6F7FE0', rough=.45),
    'rotor-green':  dict(color='#2FC36B', rough=.45),
    'foam-blue':    dict(color='#2C74C9', rough=.95),
    'floss-white':  dict(color='#F0F1EC', rough=.95),
    'red-devil':    dict(color='#C8202A', rough=.35),
    'panel-cyan':   dict(color='#3BA7C4', rough=.4),
    'lid-orange':   dict(color='#EE7D1C', rough=.4),
    'hose-green':   dict(color='#8CCB3F', rough=.3, kind='clear', alpha=.55),
    'acrylic':      dict(color='#CFE6EA', rough=.05, kind='clear', alpha=.16),
    'canister':     dict(color='#8FA3AD', rough=.25, kind='clear', alpha=.42),
    'quartz':       dict(color='#D6E8F2', rough=.05, kind='clear', alpha=.18),
    'lamp-glass':   dict(color='#DCE9F5', rough=.05, kind='clear', alpha=.30),
    'uv-glow':      dict(color='#8E7BFF', rough=.3, kind='glow'),
    'lcd':          dict(color='#22405A', rough=.2),
    'barb-blue':    dict(color='#7CC4E8', rough=.2, kind='clear', alpha=.62),
    'key-yellow':   dict(color='#E9B632', rough=.5),
    'key-green':    dict(color='#3FA66B', rough=.5),
    'pump-white':   dict(color='#F1F2EF', rough=.45),
    'tube-blue':    dict(color='#3E8FD8', rough=.45),
    'tube-lime':    dict(color='#8CCB4A', rough=.45),
    'dose':         dict(color='#6FB7E0', rough=.05, kind='clear', alpha=.40),
    'print-white':  dict(color='#FFFFFF', rough=.6),
    'print-dark':   dict(color='#14202B', rough=.6),
}

def srgb_to_linear(h):
    c = [int(h[i:i+2], 16)/255 for i in (1, 3, 5)]
    return [x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c]

def material(name):
    m = bpy.data.materials.get(name)
    if m: return m
    d = MATERIALS[name]
    m = bpy.data.materials.new(name)
    if hasattr(m, 'use_nodes'):
        try: m.use_nodes = True
        except Exception: pass
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    a = d.get('alpha', 1)
    b.inputs['Base Color'].default_value = (*srgb_to_linear(d['color']), 1)
    b.inputs['Roughness'].default_value = d.get('rough', .5)
    b.inputs['Metallic'].default_value = d.get('metal', 0)
    b.inputs['Alpha'].default_value = a
    if d.get('kind') == 'glow':
        b.inputs['Emission Color'].default_value = (*srgb_to_linear(d['color']), 1)
        b.inputs['Emission Strength'].default_value = 1.0
    if a < 1 and hasattr(m, 'surface_render_method'): m.surface_render_method = 'BLENDED'
    m.diffuse_color = (*srgb_to_linear(d['color']), a)
    m['kind'] = d.get('kind', 'solid')
    return m

# ---------------------------------------------------------------- 2D outlines (counter-clockwise, Nx2)
def circle(r, n=64, cx=0, cy=0, phase=0):
    n = _n(n)
    t = np.arange(n)/n*TAU + phase
    return np.c_[cx + r*np.cos(t), cy + r*np.sin(t)]

def ellipse(rx, ry, n=64, cx=0, cy=0):
    n = _n(n)
    t = np.arange(n)/n*TAU
    return np.c_[cx + rx*np.cos(t), cy + ry*np.sin(t)]

def superellipse(w, d, p=3.2, n=96):
    """The 'squircle' of SUNSUN trays and buckets. p=2 is an ellipse, higher is boxier. Points are evenly spaced."""
    n = _n(n)
    t = np.linspace(0, TAU, 2048, endpoint=False)
    c, s = np.cos(t), np.sin(t)
    x = np.sign(c)*np.abs(c)**(2/p)*w/2; y = np.sign(s)*np.abs(s)**(2/p)*d/2
    return resample(np.c_[x, y], n)

def rounded_rect(w, d, r, n=6, cx=0, cy=0):
    r = min(r, w/2-1e-4, d/2-1e-4); pts = []
    for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for k in range(n+1):
            a = math.radians(a0 + 90*k/n)
            pts.append((cx + sx*(w/2-r) + r*math.cos(a), cy + sy*(d/2-r) + r*math.sin(a)))
    return np.array(pts)

def stadium(w, d, n=24, cx=0, cy=0):
    return rounded_rect(w, d, min(w, d)/2 - 1e-3, n//2, cx, cy)

def arc2(r, a0, a1, n=20, cx=0, cy=0):
    """Part of a circle, in degrees, always n+1 points."""
    t = np.radians(np.linspace(a0, a1, n+1)); return np.c_[cx + r*np.cos(t), cy + r*np.sin(t)]
def polygon(pts): return np.array(pts, float)
def flat(loop, z):
    """Lift a 2D loop to height z."""
    return np.c_[loop, np.full(len(loop), float(z))]

def resample(P, n):
    Q = np.vstack([P, P[:1]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]
    u = np.linspace(0, s[-1], n, endpoint=False)
    return np.c_[np.interp(u, s, Q[:, 0]), np.interp(u, s, Q[:, 1])]

def area(P): x, y = P.T; return .5*np.sum(x*np.roll(y, -1) - np.roll(x, -1)*y)
def ccw(P): return P if area(P) > 0 else P[::-1]

def offset(P, d):
    """Move a closed loop outward by d (negative = inward), mitred at corners."""
    P = ccw(np.asarray(P, float)); a = P - np.roll(P, 1, 0); b = np.roll(P, -1, 0) - P
    a /= np.linalg.norm(a, axis=1)[:, None] + 1e-12; b /= np.linalg.norm(b, axis=1)[:, None] + 1e-12
    na = np.c_[a[:, 1], -a[:, 0]]; nb = np.c_[b[:, 1], -b[:, 0]]
    m = na + nb; L = np.linalg.norm(m, axis=1)[:, None]; m /= np.maximum(L, 1e-9)
    k = 1/np.maximum(np.sum(m*na, axis=1), .35)
    return P + m*(d*k)[:, None]

# ---------------------------------------------------------------- 2D profiles
def fillet(prof, r=.6, seg=3, closed=False):
    """Round the corners of a profile. r is one radius or a list per point (0 keeps the corner).
    Returns (points, corner_index) where corner_index marks the original corners, for the ink lines."""
    P = [np.array(p, float) for p in prof]; n = len(P)
    R = [r]*n if np.isscalar(r) else list(r)
    out, hard = [], []
    for i, p in enumerate(P):
        if not closed and i in (0, n-1): out.append(p); hard.append((i, p, False)); continue
        a, b = P[i-1], P[(i+1) % n]; u = a-p; v = b-p; lu, lv = np.linalg.norm(u), np.linalg.norm(v)
        if lu < 1e-9 or lv < 1e-9: out.append(p); continue
        u, v = u/lu, v/lv; ang = math.acos(np.clip(np.dot(u, v), -1, 1)); turn = math.pi-ang
        if turn < 1e-3: out.append(p); continue
        sharp = turn > SHARP
        if R[i] <= 0: out.append(p); hard.append((i, p, sharp)); continue
        t = min(R[i]/math.tan(ang/2), lu*.48, lv*.48); rad = t*math.tan(ang/2)
        c = p + (u+v)/np.linalg.norm(u+v)*rad/math.sin(ang/2)
        s, e = p+u*t - c, p+v*t - c
        k = max(1, seg)
        th = math.acos(np.clip(np.dot(s, e)/(np.linalg.norm(s)*np.linalg.norm(e)+1e-12), -1, 1))
        for j in range(k+1):
            f = j/k
            q = (math.sin((1-f)*th)*s + math.sin(f*th)*e)/math.sin(th) if th > 1e-4 else s
            out.append(c+q)
        hard.append((i, p, sharp))
    return np.array(out), [h for h in hard]

# ---------------------------------------------------------------- Shape
class Shape:
    """Vertices, faces (any polygon), one material per face, and ink line segments."""
    def __init__(s): s.v = np.zeros((0, 3)); s.f = []; s.m = []; s.lines = []; s.fine = []; s.vn = None
    def normals(s): return s.vn if s.vn is not None else np.full((len(s.v), 3), np.nan)
    def add(s, v, f, mat, vn=None):
        o = len(s.v); v = np.asarray(v, float); had = s.normals()
        s.vn = None if (vn is None and s.vn is None) else np.vstack([had, vn if vn is not None else np.full((len(v), 3), np.nan)])
        s.v = np.vstack([s.v, v]); s.f += [tuple(i+o for i in q) for q in f]; s.m += [mat]*len(f); return s
    def line(s, pts, closed=False, fine=False):
        P = np.asarray(pts, float)
        if len(P) < 2: return s
        (s.fine if fine else s.lines).append(np.vstack([P, P[:1]]) if closed else P); return s
    def __add__(s, o):
        r = s.copy(); k = len(r.v); r.vn = None if (s.vn is None and o.vn is None) else np.vstack([s.normals(), o.normals()]); r.v = np.vstack([r.v, o.v]); r.f += [tuple(i+k for i in q) for q in o.f]
        r.m += o.m; r.lines += [l.copy() for l in o.lines]; r.fine += [l.copy() for l in o.fine]; return r
    def __radd__(s, o): return s if o == 0 else o + s
    def copy(s):
        r = Shape(); r.v = s.v.copy(); r.f = list(s.f); r.m = list(s.m); r.vn = None if s.vn is None else s.vn.copy()
        r.lines = [l.copy() for l in s.lines]; r.fine = [l.copy() for l in s.fine]; return r
    def xf(s, M):
        r = s.copy(); M = np.array(M, float); A, t = M[:3, :3], M[:3, 3]
        ap = lambda P: P @ A.T + t
        if r.vn is not None: q = r.vn @ np.linalg.inv(A); r.vn = q/(np.linalg.norm(q, axis=1)[:, None] + 1e-12)
        r.v = ap(r.v); r.lines = [ap(l) for l in r.lines]; r.fine = [ap(l) for l in r.fine]
        if np.linalg.det(A) < 0: r.f = [q[::-1] for q in r.f]
        return r
    def move(s, x=0, y=0, z=0): return s.xf(Matrix.Translation((x, y, z)))
    def rot(s, axis, deg, pivot=(0, 0, 0)):
        p = Vector(pivot); return s.xf(Matrix.Translation(p) @ Matrix.Rotation(math.radians(deg), 4, axis) @ Matrix.Translation(-p))
    def scale(s, x=1, y=None, z=None):
        y = x if y is None else y; z = x if z is None else z
        return s.xf(Matrix.Diagonal((x, y, z, 1)))
    def mirror(s, axis='X'):
        k = [1, 1, 1]; k['XYZ'.index(axis)] = -1; return s.scale(*k)
    def paint(s, mat): r = s.copy(); r.m = [mat]*len(r.m); return r
    def noline(s): r = s.copy(); r.lines = []; r.fine = []; return r
    def finelines(s): r = s.copy(); r.fine += r.lines; r.lines = []; return r
    @property
    def bbox(s): return s.v.min(0), s.v.max(0)

def polar(shape, n, axis='Z', start=0):
    return sum((shape.rot(axis, start + 360*k/n) for k in range(n)), Shape())

# ---------------------------------------------------------------- builders
def dome(r, z, down=True, n=6, squash=1.0):
    """Profile points for a round end, from the pole to radius r. down=True makes a test-tube bottom starting at z."""
    t = np.linspace(0, math.pi/2, n+1); P = [(r*math.sin(a), z + (1-math.cos(a))*r*squash) for a in t]
    return P if down else [(x, 2*z - y) for x, y in P][::-1]

def _ring_faces(a, b, n, flip=False):
    f = [(a+i, a+(i+1) % n, b+(i+1) % n, b+i) for i in range(n)]
    return [q[::-1] for q in f] if flip else f

def wrap(outline, profile, mat, r=.6, seg=3, closed=False, cap0=False, cap1=False, inset=True, lines=True, centre=None):
    """Carry a profile [(o, z), ...] around an outline. o is the distance inside the outline (o>0 goes in).
    cap0/cap1 close the first/last ring with a flat face. A closed profile gives a ring or a hollow wall."""
    O = ccw(np.asarray(outline, float)); n = len(O)
    P, hard = fillet(profile, r, _s(seg), closed)
    s = Shape(); V = []; 
    for o, z in P: V.append(np.c_[offset(O, -o), np.full(n, z)])
    k = len(P); F = []
    # outward facing: walking the profile upward on the outside gives outward normals
    for i in range(k if closed else k-1): F += _ring_faces(i*n, ((i+1) % k)*n, n)
    if cap0: F.append(tuple(range(n))[::-1])
    if cap1: F.append(tuple((k-1)*n + i for i in range(n)))
    s.add(np.vstack(V), F, mat)
    if lines:
        corners = corner_columns(O)
        for i, p, sharp in hard:
            edge = (i == 0 and cap0) or (i == len(profile)-1 and cap1)
            if sharp or edge: s.line(np.c_[offset(O, -p[0]), np.full(n, p[1])], closed=True)
        if len(corners):
            H = [offset(O, -p[0]) for _, p, _ in hard]; Z = [p[1] for _, p, _ in hard]
            for c in corners: s.line([(*H[i][c], Z[i]) for i in range(len(H))])
    return s

def corner_columns(O):
    a = O - np.roll(O, 1, 0); b = np.roll(O, -1, 0) - O
    t = np.abs((np.arctan2(b[:, 1], b[:, 0]) - np.arctan2(a[:, 1], a[:, 0]) + math.pi) % TAU - math.pi)
    return np.where(t > SHARP)[0]

def loft(rings, mat, cap0=False, cap1=False, ink=(), closed=False):
    """Skin a stack of 3D loops that all have the same number of points, bottom to top. ink lists the rings to draw."""
    R = [np.asarray(q, float) for q in rings]; n = len(R[0]); k = len(R); F = []
    for i in range(k if closed else k-1): F += _ring_faces(i*n, ((i+1) % k)*n, n)
    if cap0: F.append(tuple(range(n))[::-1])
    if cap1: F.append(tuple((k-1)*n+i for i in range(n)))
    s = Shape().add(np.vstack(R), F, mat)
    for i in ink: s.line(R[i], closed=True)
    return s

def slot_strip(surf, a, b, width, mat='slot', n=7, lift=.22, fine=True):
    """A slot drawn on a curved surface: a dark strip with rounded ends and a line round it.
    surf(t, w) gives the point at t along the slot (0 to 1 from a to b) and w mm to its side."""
    t = np.linspace(0, 1, n); L = np.linalg.norm(surf(0, 0)[0]-surf(1, 0)[0]); h = width/2; q = t*L; e = np.sqrt(np.clip(1-np.clip(1-np.minimum(q, L-q)/h, 0, 1)**2, .0, 1)); e = np.maximum(e, .35); lo, hi = [], []
    for ti, k in zip(t, e): (p, nr), (u, nu) = surf(ti, -h*k), surf(ti, h*k); lo.append(p+nr*lift); hi.append(u+nu*lift)
    V = np.vstack([lo, hi]); s = Shape(); F = [(i, i+1, n+i+1, n+i) for i in range(n-1)]; a0, b0, c0 = V[list(F[n//2])][:3]
    if np.dot(np.cross(b0-a0, c0-a0), surf(.5, 0)[1]) < 0: F = [f[::-1] for f in F]
    return s.add(V, F, mat).line(np.vstack([lo, hi[::-1]]), closed=True, fine=fine)

def lathe(profile, mat, r=.5, seg=3, n=48, closed=False, lines=True):
    """Spin a profile [(radius, z), ...] about Z. Points at radius 0 close to a pole."""
    n = _n(n); P, hard = fillet(profile, r, _s(seg), closed)
    s = Shape(); t = np.arange(n)/n*TAU; c, si = np.cos(t), np.sin(t); idx = []; V = []; cnt = 0
    for rad, z in P:
        if rad < 1e-6: V.append([(0, 0, z)]); idx.append((cnt, 1)); cnt += 1
        else: V.append(np.c_[rad*c, rad*si, np.full(n, z)]); idx.append((cnt, n)); cnt += n
    F = []; k = len(P)
    for i in range(k if closed else k-1):
        (a, na), (b, nb) = idx[i], idx[(i+1) % k]
        if na == 1 and nb == 1: continue
        if na == 1: F += [(a, b+(j+1) % n, b+j) for j in range(n)]
        elif nb == 1: F += [(a+j, a+(j+1) % n, b) for j in range(n)]
        else: F += _ring_faces(a, b, n)
    s.add(np.vstack(V), F, mat)
    if lines:
        for i, p, sharp in hard:
            end = not closed and i in (0, len(profile)-1)
            if p[0] > 1e-6 and (sharp or end): s.line(np.c_[p[0]*c, p[0]*si, np.full(n, p[1])], closed=True)
    return s

def torus(R, r, mat, n=96, m=12, lines=False, outline=None):
    """O-ring. Pass an outline to make a seal that follows a tray or a head instead of a circle."""
    O = circle(R, n) if outline is None else ccw(np.asarray(outline, float)); n = len(O)
    s = Shape(); V = []
    for j in range(m):
        a = -j/m*TAU; V.append(np.c_[offset(O, r*math.cos(a)), np.full(n, r*math.sin(a))])
    F = []
    for j in range(m): F += _ring_faces(((j+1) % m)*n, j*n, n)
    s.add(np.vstack(V), F, mat)
    return s

def plate(outline, holes, z0, z1, mat, bevel=.4, seg=2, lines=True, hole_lines=True, fine_holes=False, hole_z=None):
    """A flat moulding with any number of holes: tray floors, grilles, covers, spoked discs."""
    def curve(b):
        cu = bpy.data.curves.new('p', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
        cu.extrude = max((z1-z0)/2 - b, 1e-4); cu.bevel_depth = b; cu.bevel_resolution = max(seg-1, 0); cu.offset = -b if b else 0
        for L in [outline, *holes]:
            L = np.asarray(L, float); sp = cu.splines.new('POLY'); sp.points.add(len(L)-1)
            sp.points.foreach_set('co', np.c_[L, np.zeros(len(L)), np.ones(len(L))].ravel()); sp.use_cyclic_u = True
        ob = bpy.data.objects.new('p', cu); bpy.context.scene.collection.objects.link(ob)
        dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        bpy.data.objects.remove(ob); bpy.data.curves.remove(cu); return me
    me = curve(bevel); bm = bmesh.new(); bm.from_mesh(me); bpy.data.meshes.remove(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-3)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.verts.ensure_lookup_table(); zc = (z0+z1)/2
    s = Shape().add([(v.co.x, v.co.y, v.co.z+zc) for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces], mat); bm.free()
    if lines:
        for k, L in enumerate([outline, *holes]):
            if k and not hole_lines: break
            L = np.asarray(L, float)
            for z in ((z0, z1) if not k or hole_z is None else (hole_z,)): s.line(np.c_[L, np.full(len(L), z)], closed=True, fine=bool(k and fine_holes))
            for c in corner_columns(L): s.line([(*L[c], z0), (*L[c], z1)], fine=bool(k and fine_holes))
    return s

def box(w, d, h, mat, r=.6, seg=2, corner=None, z=0):
    """A block standing on z, corners rounded in plan by `corner` and edges by r."""
    O = rounded_rect(w, d, corner, 5) if corner else polygon([(-w/2, -d/2), (w/2, -d/2), (w/2, d/2), (-w/2, d/2)])
    if not corner and r > 0: 
        s = wrap(rounded_rect(w, d, r*1.02, seg), [(r, z), (0, z), (0, z+h), (r, z+h)], mat, r=r*.98, seg=seg, cap0=True, cap1=True, lines=False)
        for zz in (z, z+h): s.line(np.c_[O, np.full(4, zz)], closed=True)
        for x, y in O: s.line([(x, y, z), (x, y, z+h)])
        return s
    e = max(r, .01)
    return wrap(O, [(e*1.5, z), (0, z), (0, z+h), (e*1.5, z+h)], mat, r=r, seg=seg, cap0=True, cap1=True)

def smooth_path(pts, n=12, closed=False):
    """Catmull-Rom through points, for hoses and cables."""
    P = [Vector(p) for p in pts]; out = []
    m = len(P); g = (lambda i: P[i % m]) if closed else (lambda i: P[max(0, min(m-1, i))])
    for i in range(m if closed else m-1):
        a, b, c, d = g(i-1), g(i), g(i+1), g(i+2)
        for k in range(n):
            t = k/n; out.append(.5*((2*b) + (c-a)*t + (2*a-5*b+4*c-d)*t*t + (3*b-a-3*c+d)*t**3))
    if not closed: out.append(P[-1])
    return np.array([tuple(v) for v in out])

def arc(c, r, a0, a1, n=12, plane='XZ'):
    t = np.radians(np.linspace(a0, a1, n+1)); u, v = r*np.cos(t), r*np.sin(t); z = np.zeros(n+1)
    q = {'XZ': np.c_[u, z, v], 'YZ': np.c_[z, u, v], 'XY': np.c_[u, v, z]}[plane]; return q + np.array(c)

def tube(path, rad, mat, m=12, closed=False, caps=True, wall=0, lines=False, radii=None):
    """Sweep a round section along a path. wall>0 makes it hollow. radii gives one radius per path point."""
    P = np.asarray(path, float); n = len(P)
    T = np.roll(P, -1, 0) - np.roll(P, 1, 0) if closed else np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12
    u = np.cross(T[0], (0, 0, 1) if abs(T[0][2]) < .9 else (1, 0, 0)); u /= np.linalg.norm(u); U = [u]
    for i in range(1, n):
        u = U[-1] - T[i]*np.dot(U[-1], T[i]); U.append(u/np.linalg.norm(u))
    U = np.array(U); W = np.cross(T, U); a = np.arange(m)/m*TAU
    R = np.full(n, rad) if radii is None else np.asarray(radii, float)
    def shell(R): return (P[:, None] + R[:, None, None]*(np.cos(a)[None, :, None]*U[:, None] + np.sin(a)[None, :, None]*W[:, None])).reshape(-1, 3)
    s = Shape(); F = []
    for i in range(n if closed else n-1): F += _ring_faces(i*m, ((i+1) % n)*m, m)
    V = shell(R)
    if wall:
        k = len(V); V = np.vstack([V, shell(R-wall)])
        for i in range(n if closed else n-1): F += [tuple(k+j for j in q[::-1]) for q in _ring_faces(i*m, ((i+1) % n)*m, m)]
        if not closed: F += _ring_faces(k, 0, m) + _ring_faces((n-1)*m, k+(n-1)*m, m)
    elif caps and not closed: F += [tuple(range(m))[::-1], tuple((n-1)*m+i for i in range(m))]
    s.add(V, F, mat)
    if lines or (caps and not closed):
        for i in (0, n-1): s.line(shell(R)[i*m:(i+1)*m], closed=True)
    return s

def hose_barb(r_in, steps, mat, bore=None, z=0, n=32):
    """Stepped hose tail. steps = [(radius, height), ...] from the bottom up; each step tapers like a real barb."""
    prof = [(r_in, z)]; 
    for rad, h in steps: prof += [(rad, z), (rad*.93, z+h)]; z += h
    b = bore or steps[-1][0]*.72; prof += [(b, z), (b, prof[0][1])]
    return lathe(prof, mat, r=.25, seg=2, n=n, closed=True)

def text(body, size, mat, depth=.25, font=None, align='CENTER'):
    """Raised lettering, lying in XY and facing +Z. No ink lines: the fill is the mark."""
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = body; cu.size = size; cu.extrude = depth/2
    cu.align_x = align; cu.align_y = 'CENTER'; cu.resolution_u = 2
    if font: cu.font = bpy.data.fonts.load(font, check_existing=True)
    ob = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    s = Shape().add([tuple(v.co) for v in me.vertices], [tuple(p.vertices) for p in me.polygons], mat)
    bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return s

# ---------------------------------------------------------------- booleans and blended forms
def _to_obj(s, name='tmp'):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in s.v], [], s.f)
    names = list(dict.fromkeys(s.m))
    for k in names: me.materials.append(material(k))
    me.polygons.foreach_set('material_index', [names.index(k) for k in s.m]); me.update()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob

def thin(s, ratio):
    """Fewer triangles for small copies. Ink lines are kept; exact normals are not."""
    o = _to_obj(s); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    names = [x.name for x in me.materials]; r = Shape(); r.v = np.array([tuple(v.co) for v in me.vertices]); r.f = [tuple(p.vertices) for p in me.polygons]; r.m = [names[p.material_index] for p in me.polygons]; r.lines, r.fine = s.lines, s.fine
    d = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(d); bpy.data.meshes.remove(me); return r

def tidy(s, angle=.6):
    """Remove the slivers a boolean leaves on flat faces, then triangulate evenly."""
    names = list(dict.fromkeys(s.m)); bm = bmesh.new(); vs = [bm.verts.new(v) for v in s.v]
    for q, m in zip(s.f, s.m):
        try: bm.faces.new([vs[i] for i in q]).material_index = names.index(m)
        except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-3)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=2e-3)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(angle), verts=bm.verts, edges=bm.edges, delimit={'MATERIAL'})
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4], quad_method='BEAUTY', ngon_method='BEAUTY')
    for v in [v for v in bm.verts if not v.link_faces]: bm.verts.remove(v)
    bm.verts.index_update(); r = Shape(); r.v = np.array([tuple(v.co) for v in bm.verts]); r.f = [tuple(v.index for v in f.verts) for f in bm.faces]
    r.m = [names[f.material_index] for f in bm.faces]; r.lines, r.fine = s.lines, s.fine; bm.free(); return r

def _from_obj(ob, keep=None):
    me = ob.data; s = Shape(); names = [m.name for m in me.materials]
    s.v = np.array([tuple(v.co) for v in me.vertices]) if len(me.vertices) else np.zeros((0, 3))
    s.f = [tuple(p.vertices) for p in me.polygons]; s.m = [names[p.material_index] if names else 'abs-black' for p in me.polygons]
    return s

def boolean(a, b, op='DIFFERENCE', solver='MANIFOLD', lines=True, cut_mat=None):
    """Cut, join or intersect. Ink lines are kept where they still lie on the result, and new cut edges are inked."""
    if cut_mat: b = b.paint(cut_mat)
    A, B = _to_obj(a), _to_obj(b); m = A.modifiers.new('b', 'BOOLEAN'); m.object = B; m.operation = op; m.solver = solver
    if solver == 'EXACT': m.use_self = True
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(A.evaluated_get(dg)); 
    names = [x.name for x in me.materials if x]; 
    r = Shape(); r.v = np.array([tuple(v.co) for v in me.vertices]) if len(me.vertices) else np.zeros((0, 3))
    r.f = [tuple(p.vertices) for p in me.polygons]; r.m = [names[p.material_index] if names else a.m[0] for p in me.polygons]
    for o in (A, B): d = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(d)
    bpy.data.meshes.remove(me)
    if not len(r.f): raise RuntimeError('boolean produced nothing: check both shapes are closed')
    if lines:
        tree = BVHTree.FromPolygons([Vector(v) for v in r.v], r.f)
        for src, dst in ((a.lines, r.lines), (a.fine, r.fine), *(((b.lines, r.lines), (b.fine, r.fine)) if op == 'UNION' else ())):
            for l in src: dst += _split_near(l, tree, 1.2)
        r.lines += _new_edges(r, a, b)
    return tidy(r)

def _split_near(l, tree, tol):
    keep = [tree.find_nearest(Vector(p))[3] for p in l]; out = []; cur = []
    for p, d in zip(l, keep):
        if d is not None and d < tol: cur.append(p)
        else:
            if len(cur) > 1: out.append(np.array(cur))
            cur = []
    if len(cur) > 1: out.append(np.array(cur))
    return out

def _new_edges(r, a, b):
    """Sharp edges where surface A meets surface B: found as sharp edges lying on both originals."""
    ta = BVHTree.FromPolygons([Vector(v) for v in a.v], a.f); tb = BVHTree.FromPolygons([Vector(v) for v in b.v], b.f)
    bm = bmesh.new(); vs = [bm.verts.new(v) for v in r.v]
    for q in r.f:
        try: bm.faces.new([vs[i] for i in q])
        except ValueError: pass
    bm.normal_update(); out = []
    for e in bm.edges:
        if len(e.link_faces) != 2 or e.calc_face_angle(0) < SHARP: continue
        p, q = e.verts[0].co, e.verts[1].co
        if all(t.find_nearest(x)[3] < .02 for t in (ta, tb) for x in (p, q)): out.append(np.array([tuple(p), tuple(q)]))
    bm.free(); return out

def sdf_mesh(fn, lo, hi, voxel, mat, adaptivity=.02, keep=1.0, project=2, clip=(), ink_clip=True):
    """Mesh a signed distance function fn(P)->d (P is Nx3, mm). For soft, blended mouldings that profiles cannot make.
    Vertices are pulled back onto the exact surface; `keep` < 1 thins the mesh afterwards.
    clip = [(z, 'above'|'below'), ...] saws the form off flat at a height, leaving a crisp inked edge."""
    import openvdb as vdb
    if LOD < 1: voxel, keep = voxel*LOD**-.4, keep*LOD
    lo, hi = np.array(lo, float), np.array(hi, float); n = np.ceil((hi-lo)/voxel).astype(int)+1
    ax = [lo[i] + voxel*np.arange(n[i]) for i in range(3)]; D = np.empty(n, np.float32)
    for i, x in enumerate(ax[0]):
        Y, Z = np.meshgrid(ax[1], ax[2], indexing='ij'); D[i] = fn(np.c_[np.full(Y.size, x), Y.ravel(), Z.ravel()]).reshape(Y.shape)
    band = 4*voxel; g = vdb.FloatGrid(background=band); g.copyFromArray(np.clip(D, -band, band)); del D
    pts, tris, quads = g.convertToPolygons(0.0, adaptivity)
    V = pts*voxel + lo
    for _ in range(project): d = fn(V); G = sdf_grad(fn, V, voxel*.25); V = V - G*np.clip(d, -voxel, voxel)[:, None]
    F = [tuple(map(int, t[::-1])) for t in tris] + [tuple(map(int, q[::-1])) for q in quads]
    s = Shape().add(V, F, mat)
    if keep < 1:
        o = _to_obj(s); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = keep
        dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        s = Shape().add([tuple(v.co) for v in me.vertices], [tuple(p.vertices) for p in me.polygons], mat)
        d = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(d); bpy.data.meshes.remove(me)
    # make sure faces look outward
    a, b, c = (s.v[[q[i] for q in s.f[:400]]] for i in range(3)); N = np.cross(b-a, c-a); G = sdf_grad(fn, (a+b+c)/3, voxel*.25)
    if np.sum(N*G) < 0: s.f = [q[::-1] for q in s.f]
    s = _split_by_normal(s, fn, voxel*.2)
    for z, side in clip: s = _saw(s, z, side, mat, ink_clip)
    return s

def _split_by_normal(s, fn, h, ang=9):
    """Give each corner the normal found just inside its face. Flat areas stay flat right up to a rounded edge,
    however few triangles they use. Vertices are only split where the normals really differ."""
    F = [tuple(t) for q in s.f for t in ([q] if len(q) == 3 else [(q[0], q[1], q[2]), (q[0], q[2], q[3])])]; T = np.array(F); m = s.m[0]
    P = s.v[T]; C = P.mean(1, keepdims=True); G = sdf_grad(fn, (P*.8 + C*.2).reshape(-1, 3), h).reshape(-1, 3, 3); VN = sdf_grad(fn, s.v, h)
    V, N, new, lim = [], [], np.empty_like(T), math.cos(math.radians(ang)); slots = {}
    for i in range(len(T)):
        for j in range(3):
            v = T[i, j]; g = G[i, j]; g = VN[v] if g @ VN[v] > lim else g
            for k in slots.setdefault(v, []):
                if N[k] @ g > lim: new[i, j] = k; break
            else: slots[v].append(len(V)); new[i, j] = len(V); V.append(s.v[v]); N.append(g)
    return Shape().add(np.array(V), [tuple(map(int, t)) for t in new], m, vn=np.array(N))

def _saw(s, z, side, mat, ink):
    bm = bmesh.new(); tag = bm.verts.layers.float_vector.new('n'); vs = [bm.verts.new(v) for v in s.v]
    for v, n in zip(vs, s.vn): v[tag] = Vector(n) if not np.isnan(n[0]) else Vector((0, 0, 0))
    for q in s.f:
        try: bm.faces.new([vs[i] for i in q])
        except ValueError: pass
    up = side == 'above'
    r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], dist=1e-4, plane_co=(0, 0, z), plane_no=(0, 0, 1), clear_outer=up, clear_inner=not up)
    cut = [e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
    # loops of the cut, for the ink and for the cap. Followed by position, because corners may hold several split vertices.
    nxt, pos = {}, {}
    for e in cut:
        ka, kb = ((round(v.co.x, 3), round(v.co.y, 3)) for v in e.verts)
        if ka == kb: continue
        pos[ka], pos[kb] = e.verts[0].co.copy(), e.verts[1].co.copy(); nxt.setdefault(ka, set()).add(kb); nxt.setdefault(kb, set()).add(ka)
    loops, seen = [], set()
    for v0 in nxt:
        if v0 in seen: continue
        L, prev, cur = [], None, v0
        while cur is not None and cur not in seen: seen.add(cur); L.append(pos[cur]); c = [q for q in nxt[cur] if q != prev and q not in seen]; prev, cur = cur, (c[0] if c else None)
        if len(L) > 2: loops.append(L)
    bm.verts.index_update(); bm.verts.ensure_lookup_table()
    o = Shape(); V = np.array([tuple(v.co) for v in bm.verts]); N = np.array([tuple(v[tag]) for v in bm.verts]); N[np.linalg.norm(N, axis=1) < .5] = np.nan
    F = [tuple(v.index for v in f.verts) for f in bm.faces]; o.add(V, F, mat, vn=N)
    if loops:   # a separate cap keeps the edge hard
        P = [np.array([(q.x, q.y) for q in L]) for L in loops]; flat = []; E = []
        for p in P: k = len(flat); flat += [Vector(q) for q in p]; E += [(k+i, k+(i+1) % len(p)) for i in range(len(p))]
        allp = np.vstack(P); lo2, hi2 = allp.min(0), allp.max(0); st = max((hi2-lo2).max()/18, 3)      # inner points: no slivers, smooth shading
        for gx in np.arange(lo2[0]+st/2, hi2[0], st):
            for gy in np.arange(lo2[1]+st/2, hi2[1], st):
                if sum(_pip(p, (gx, gy)) for p in P) % 2 and np.min(np.hypot(allp[:, 0]-gx, allp[:, 1]-gy)) > st*.4: flat.append(Vector((gx, gy)))
        from mathutils.geometry import delaunay_2d_cdt
        cv, _, cf, *_ = delaunay_2d_cdt(flat, E, [], 0, 1e-5); C = np.array([tuple(v) for v in cv]); keep = []
        def inside(q): return sum(_pip(p, q) for p in P) % 2 == 1
        for f in cf:
            if inside(C[list(f)].mean(0)): keep.append(tuple(f) if up else tuple(f)[::-1])
        a, b, c = C[list(keep[0])][:3]; 
        if ((b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]) > 0) != up: keep = [f[::-1] for f in keep]
        o.add(np.c_[C, np.full(len(C), z)], keep, mat, vn=np.tile([0, 0, 1. if up else -1.], (len(C), 1)))
        if ink:
            for p in P:
                if len(p) > 8:
                    q = resample(ccw(p), min(220, max(32, len(p)))); q = offset(q, .22 if p is max(P, key=lambda t: abs(area(t))) else -.22)
                    o.line(np.c_[q, np.full(len(q), z)], closed=True)
    o.lines = s.lines + o.lines; o.fine = s.fine + o.fine; bm.free(); return o

def _pip(P, q):
    x, y = P.T; X, Y = np.roll(x, -1), np.roll(y, -1); c = (y > q[1]) != (Y > q[1])
    return int(np.sum(c & (q[0] < (X-x)*(q[1]-y)/np.where(Y == y, 1e-12, Y-y) + x)) % 2)

def sdf_grad(fn, P, h):
    G = np.empty_like(P)
    for k in range(3): e = np.zeros(3); e[k] = h; G[:, k] = (fn(P+e) - fn(P-e))
    return G/(np.linalg.norm(G, axis=1)[:, None] + 1e-12)

def on_surface(fn, pts, lift=.32, steps=14, h=.2):
    """Drop a drawn line onto an sdf surface, lifted a hair so it stays visible."""
    P = np.asarray(pts, float).copy()
    for _ in range(steps): P -= sdf_grad(fn, P, h)*np.clip(fn(P), -6, 6)[:, None]
    return P + sdf_grad(fn, P, h)*lift

# distance helpers, all vectorised over Nx3 points
def smin(a, b, k): h = np.clip(.5 + .5*(b-a)/k, 0, 1); return b*(1-h) + a*h - k*h*(1-h)
def smax(a, b, k): return -smin(-a, -b, k)
def sd_box(P, c, half, r=0): q = np.abs(P - np.array(c)) - np.array(half) + r; return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
def sd_capsule(P, a, b, r): a, b = np.array(a, float), np.array(b, float); ab = b-a; t = np.clip(((P-a)@ab)/(ab@ab), 0, 1); return np.linalg.norm(P - a - t[:, None]*ab, axis=1) - r
def sd_cyl(P, c, r, z0, z1, round_=0):
    d = np.linalg.norm(P[:, :2] - np.array(c)[:2], axis=1) - r + round_; e = np.abs(P[:, 2] - (z0+z1)/2) - (z1-z0)/2 + round_
    return np.minimum(np.maximum(d, e), 0) + np.hypot(np.maximum(d, 0), np.maximum(e, 0)) - round_
def sd_superellipse(P, w, d, p):
    x, y = np.abs(P[:, 0])/(w/2) + 1e-9, np.abs(P[:, 1])/(d/2) + 1e-9; g = (x**p + y**p)**(1/p)
    gx, gy = x**(p-1)*g**(1-p)/(w/2), y**(p-1)*g**(1-p)/(d/2); return (g-1)/np.maximum(np.hypot(gx, gy), 1e-6)

# ---------------------------------------------------------------- assemblies
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
ONLY = [x for x in os.environ.get('RFM_ONLY', '').split(',') if x]
AXES = {'+X': (1, 0, 0), '-X': (-1, 0, 0), '+Y': (0, 1, 0), '-Y': (0, -1, 0), '+Z': (0, 0, 1), '-Z': (0, 0, -1)}

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.preferences.filepaths.save_version = 0
    bpy.context.scene.unit_settings.system = 'METRIC'; bpy.context.scene.unit_settings.scale_length = .001

def dims(name):
    """Dimensions live in models/data/dims/<name>.json so a tape measure can correct them without touching code.
    Each entry is {"mm": number, "basis": "published|photo|scaled|guess", "note": "..."}."""
    d = json.load(open(os.path.join(ROOT, 'data', 'dims', name + '.json')))
    class D(dict): __getattr__ = dict.__getitem__
    return D({k: v['mm'] for k, v in d['dims'].items()})

class Assembly:
    def __init__(s, id, title, **meta): s.id, s.title, s.meta, s.parts = id, title, meta, []

    def part(s, id, shape, label, at=(0, 0, 0), axis='+Z', group=None, pivot=None, like=None, turn=0, extent=None, depth=None, **meta):
        """Register one part, already in its assembled position (or moved there by `at`).
        depth(V, a) may correct the baked shading, given vertex positions V and values a (1 = open, 0 = buried).
        Pass a function instead of a shape and RFM_ONLY=id,id builds just those parts, for quick work on one piece."""
        if ONLY and (id not in ONLY or (like and like not in ONLY)): return None
        if callable(shape): shape = shape()
        if any(p['id'] == id for p in s.parts): raise ValueError(f'duplicate part id {id}')
        if like:   # same moulding again, moved by `at` and turned about Z: stored once in the file
            src = s.get(like); T = Matrix.Translation(at) @ Matrix.Rotation(math.radians(turn), 4, 'Z'); shape = src['shape'].xf(T); pivot = np.array(T @ Vector(src['pivot']))
        else: shape = shape.move(*at) if any(at) else shape
        lo, hi = shape.bbox
        if extent: lo, hi = lo.copy(), hi.copy(); lo[2], hi[2] = extent      # ignore trailing cables when spacing parts
        s.parts.append(dict(id=id, label=label, shape=shape, axis=axis, group=group, lo=lo, hi=hi, dist=0.0, like=like, turn=turn, depth=depth,
                            pivot=np.array(pivot if pivot is not None else (lo+hi)/2, float), order=1000+len(s.parts), meta=meta))      # unstacked parts are numbered last
        return s.parts[-1]

    def get(s, id): return next(p for p in s.parts if p['id'] == id)

    def stack(s, axis, ids, anchor, gap=18, gaps=None):
        """Spread parts along one straight axis so nothing overlaps. ids run from the +axis end to the - end.
        The anchor stays put. A tuple inside ids moves as one. A list of lists stands side by side, each its own column."""
        k = 'XYZ'.index(axis); gaps = gaps or {}; have = {p['id'] for p in s.parts}
        if ONLY:
            pick = lambda r: [c for c in ([q for q in col if q in have] for col in r) if c] if isinstance(r, list) else (r if r in have else None) if isinstance(r, str) else tuple(q for q in r if q in have)
            ids = [r for r in map(pick, ids) if r]
            if anchor not in have: return
        norm = lambda r: (r,) if isinstance(r, str) else r
        ext = lambda row: (min(s.get(i)['lo'][k] for i in row), max(s.get(i)['hi'][k] for i in row))
        a = next(i for i, r in enumerate(ids) if not isinstance(r, list) and anchor in norm(r))
        def put(rows, edge, up):
            for r in rows:
                if isinstance(r, list): edge = (max if up else min)(put([norm(q) for q in (c[::-1] if up else c)], edge, up) for c in r); continue
                r = norm(r); lo, hi = ext(r); g = gaps.get(r[0], gap)
                d = max(0, edge + g - lo) if up else max(0, hi - (edge - g)); edge = hi + d if up else lo - d
                for i in r: s.get(i)['dist'] = float(d); s.get(i)['axis'] = ('+' if up else '-') + axis
            return edge
        lo, hi = ext(norm(ids[a])); put(ids[:a][::-1], hi, True); put(ids[a+1:], lo, False); n = getattr(s, '_next', 0)      # numbering carries on from one stack to the next
        for r in ids:
            for q in (sum(r, []) if isinstance(r, list) else [r]):
                for i in norm(q): s.get(i)['order'] = n
                n += 1
        s._next = n

    def slide(s, id, axis, dist):
        if ONLY and id not in ONLY: return
        p = s.get(id); p['axis'], p['dist'] = axis, float(dist)

    # -------- to Blender objects
    def build(s, explode=0.0):
        root = bpy.data.objects.new(s.id, None); bpy.context.scene.collection.objects.link(root)
        root.scale = (.001,)*3; root['assembly'] = s.id; root['title'] = s.title; root['units'] = 'mm under this node, metres above'
        for k, v in s.meta.items(): root[k] = v
        s.root = root
        for p in s.parts:
            if p['like']:
                src = s.get(p['like'])['ob']; ob = src.copy(); ob.name = p['id']; bpy.context.scene.collection.objects.link(ob); ob.rotation_euler = (0, 0, math.radians(p['turn']))
            else:
                ob = _to_obj(p['shape'].move(*(-p['pivot'])), p['id']); me = ob.data
                for f in me.polygons: f.use_smooth = True
                me.set_sharp_from_angle(angle=math.radians(38))
                w = ob.modifiers.new('wn', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 80
                _exact_normals(ob, p['shape'].normals())
            ob.parent = root; v = np.array(AXES[p['axis']])*p['dist']
            ob.location = Vector(p['pivot'] + v*explode)
            ob['part'] = p['id']; ob['label'] = p['label']; ob['order'] = p['order']
            ob['explode'] = [float(v[0]), float(v[2]), float(-v[1])]     # glTF axes (Y up), millimetres
            if p['group']: ob['group'] = p['group']
            for k, v2 in p['meta'].items(): ob[k] = [float(v2[0]), float(v2[2]), float(-v2[1])] if k == 'anchor' else v2      # anchor: where a label points, in mm
            # lines are grouped by weight, and by whether they lie on a dark plastic (the site prints those pale)
            if p['like']: groups = [(suf, None) for suf in s.get(p['like'])['inks']]
            else:
                tree = BVHTree.FromPolygons([Vector(v) for v in p['shape'].v], p['shape'].f); g = {}
                for suf, L in (('ink', p['shape'].lines), ('fine', p['shape'].fine)):
                    for l in L:
                        hit = tree.find_nearest(Vector(l[len(l)//3])); dark = hit[2] is not None and _is_dark(p['shape'].m[hit[2]])
                        g.setdefault(suf + ('-dark' if dark else ''), []).append(l)
                groups = list(g.items()); p['inks'] = list(g)
            for suf, L in groups:
                if p['like']: lo = bpy.data.objects.new(f"{p['id']}__{suf}", bpy.data.objects[f"{p['like']}__{suf}"].data); bpy.context.scene.collection.objects.link(lo)
                else: lo = _line_obj([l - p['pivot'] for l in L], f"{p['id']}__{suf}")
                lo.parent = ob; lo['ink'] = suf
            p['ob'] = ob
        bpy.context.view_layer.update(); return root

    def bake_depth(s, reach=26, samples=48):
        """Ambient occlusion into vertex colour. Parts are baked pulled apart, so shading is right in both states."""
        sc = bpy.context.scene; sc.render.engine = 'CYCLES'; pr = bpy.context.preferences.addons['cycles'].preferences
        try:
            pr.compute_device_type = 'METAL'; pr.get_devices()
            for d in pr.devices: d.use = d.type == 'METAL'
            sc.cycles.device = 'GPU'
        except Exception: pass
        w = sc.world or bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = reach; sc.cycles.samples = samples; sc.render.bake.target = 'VERTEX_COLORS'
        s.root.scale = (1, 1, 1); todo = [p['ob'] for p in s.parts if not p['like']]; home = {}
        for i, o in enumerate(todo): home[o] = o.location.copy(); o.location = (i*900, 0, 0)
        hide = [o for o in bpy.data.objects if o.type == 'MESH' and o not in todo]
        for o in hide: o.hide_render = True
        bpy.ops.object.select_all(action='DESELECT')
        for o in todo:
            c = o.data.color_attributes.new('depth', 'BYTE_COLOR', 'POINT'); o.data.color_attributes.active_color = c; o.select_set(True)
        bpy.context.view_layer.objects.active = todo[0]; bpy.ops.object.bake(type='AO')
        fix = {p['ob']: p for p in s.parts if p['depth']}      # depth='open' leaves a part unshaded: right for bare rods and rings
        for o in todo:
            o.location = home[o]; me = o.data; n = len(me.vertices); c = me.color_attributes['depth']; a = np.empty(n*4, np.float32); c.data.foreach_get('color', a); a = a.reshape(-1, 4)
            v = np.clip(a[:, 0], 0, 1); v = np.clip((v-.12)/.80, 0, 1)**.85
            if o in fix: co = np.empty(n*3, np.float32); me.vertices.foreach_get('co', co); v = fix[o]['depth'](co.reshape(-1, 3) + fix[o]['pivot'], v) if callable(fix[o]['depth']) else np.ones(n, np.float32)
            a[:, 0] = a[:, 1] = a[:, 2] = v; a[:, 3] = 1; c.data.foreach_set('color', a.ravel())
        for o in hide: o.hide_render = False
        s.root.scale = (.001,)*3

    def stats(s):
        rows = []
        for p in s.parts:
            tri = sum(len(f)-2 for f in p['shape'].f); seg = sum(len(_thin(l))-1 for l in p['shape'].lines + p['shape'].fine)
            rows.append(dict(id=p['id'], label=p['label'], tris=tri, ink_segments=seg, size_mm=[round(float(x), 1) for x in p['hi']-p['lo']],
                             explode_mm=round(p['dist'], 1), axis=p['axis'], order=p['order'], group=p['group'],
                             materials=sorted(set(p['shape'].m)), **{k: v for k, v in p['meta'].items() if k != 'raw_normals'}))
        return rows

    def export(s, quiet=False):
        out = os.path.join(ROOT, 'out'); os.makedirs(out, exist_ok=True)
        reset_scene_keep_materials(); s.build(); s.bake_depth(); raw = os.path.join(out, s.id + '.raw.glb')
        bpy.ops.export_scene.gltf(filepath=raw, export_format='GLB', export_apply=True, export_extras=True, use_mesh_edges=True,
                                  export_yup=True, export_texcoords=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_skins=False, export_morph=False)
        rows = s.stats(); once = [r for r, p in zip(rows, s.parts) if not p['like']]; lo = np.min([p['lo'] for p in s.parts], 0); hi = np.max([p['hi'] for p in s.parts], 0)
        man = dict(assembly=s.id, title=s.title, **s.meta, size_mm=[round(float(x), 1) for x in hi-lo], tris=sum(r['tris'] for r in rows),
                   ink_segments=sum(r['ink_segments'] for r in rows), parts=rows)
        man['unique_tris'] = sum(r['tris'] for r in once); json.dump(man, open(os.path.join(out, s.id + '.json'), 'w'), indent=1)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, s.id + '.blend'), compress=True)
        for p in s.parts:
            if not p['like']:
                for v, m, c in inside_out(p['shape']): print(f"INSIDE OUT  {p['id']}: a {m} piece near {c} ({v} mm3)")
        if not quiet:
            for r in rows: print(f"  {r['order']:>2} {r['id']:<22} {r['tris']:>6} tris {r['ink_segments']:>5} seg  {r['size_mm']}  {r['axis']} {r['explode_mm']}")
            print(f"EXPORTED {s.id}: {man['tris']} tris drawn, {man['unique_tris']} stored, {man['ink_segments']} ink segments, {man['size_mm']} mm, {os.path.getsize(raw)//1024} KB raw")
        return man

    def check(s, views=(('iso', 32, 22),), explode=0.0, size=(900, 900), tag='', only=None, ortho=True, target=None, span=None):
        """Fast grey-room pictures for judging shape. Views are (name, turn, tilt) in degrees; turn 0 is the front."""
        reset_scene_keep_materials(); s.build(explode); sc = bpy.context.scene; s.root.scale = (1, 1, 1); bpy.context.view_layer.update()
        if only:
            for p in s.parts:
                if p['id'] not in only: p['ob'].hide_render = True
        P = [p for p in s.parts if not only or p['id'] in only]; E = lambda p: np.array(AXES[p['axis']])*p['dist']*explode
        lo = np.min([p['lo']+E(p) for p in P], 0); hi = np.max([p['hi']+E(p) for p in P], 0)
        return camera_views(sc, lo, hi, views, size, os.path.join(ROOT, 'out', 'check', f"{s.id}{tag}"), ortho, target, span)

def _exact_normals(ob, vn):
    """Bake the modifier's normals, then overwrite the ones we know exactly (sdf surfaces)."""
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); ob.modifiers.clear(); old = ob.data; ob.data = me
    n = len(me.loops); L = np.empty(n*3, np.float32); me.corner_normals.foreach_get('vector', L); L = L.reshape(-1, 3)
    vi = np.empty(n, np.int32); me.loops.foreach_get('vertex_index', vi); X = vn[vi]; ok = ~np.isnan(X[:, 0]); L[ok] = X[ok]
    me.normals_split_custom_set([tuple(map(float, x)) for x in L]); bpy.data.meshes.remove(old)

def inside_out(shape):
    """Find closed pieces whose faces point inward. Returns a list of (volume mm3, material, centre)."""
    key, parent = {}, []; vid = np.empty(len(shape.v), int)
    for i, v in enumerate(np.round(shape.v, 3)):
        k = (v[0], v[1], v[2]); 
        if k not in key: key[k] = len(parent); parent.append(len(parent))
        vid[i] = key[k]
    def root(a):
        while parent[a] != a: parent[a] = parent[parent[a]]; a = parent[a]
        return a
    for f in shape.f:
        r = root(vid[f[0]])
        for i in f[1:]:
            q = root(vid[i])
            if q != r: parent[q] = r
    vol, info, edges = {}, {}, {}
    for f, m in zip(shape.f, shape.m):
        r = root(vid[f[0]]); P = shape.v[list(f)]; a = P[0]; vol[r] = vol.get(r, 0) + sum(np.dot(a, np.cross(P[i], P[i+1])) for i in range(1, len(f)-1))/6; info.setdefault(r, (m, P.mean(0)))
        e = edges.setdefault(r, {})
        for i in range(len(f)): a, b = vid[f[i]], vid[f[i-1]]; k = (min(a, b), max(a, b)); e[k] = e.get(k, 0) + 1
    out = []
    for r, v in vol.items():
        opened = sum(1 for n in edges[r].values() if n == 1)
        if v < -2 and opened < .02*len(edges[r]): out.append((round(float(v)), info[r][0], [round(float(x)) for x in info[r][1]]))
    return out

def _is_dark(mat):
    d = MATERIALS[mat]; c = [int(d['color'][i:i+2], 16)/255 for i in (1, 3, 5)]
    return d.get('kind', 'solid') == 'solid' and .30*c[0] + .59*c[1] + .11*c[2] < .36

def _thin(l):
    """Drop points a pen would not notice: keeps the line within a hair of the original (Douglas-Peucker)."""
    n = len(l)
    if n < 4: return l
    size = np.linalg.norm(l.max(0)-l.min(0)); tol = float(np.clip(size*.0009, .025, .13)); keep = np.zeros(n, bool); keep[[0, n-1]] = True
    closed = np.linalg.norm(l[0]-l[-1]) < 1e-6; st = [(0, n//2), (n//2, n-1)] if closed else [(0, n-1)]
    if closed: keep[n//2] = True
    while st:
        a, b = st.pop()
        if b-a < 2: continue
        p, d = l[a], l[b]-l[a]; q = l[a+1:b]-p; L2 = d@d; t = np.clip((q@d)/L2, 0, 1) if L2 > 1e-12 else np.zeros(len(q)); e = np.linalg.norm(q - t[:, None]*d, axis=1); i = int(e.argmax())
        if e[i] > tol: keep[a+1+i] = True; st += [(a, a+1+i), (a+1+i, b)]
    return l[keep]

def _line_obj(L, name):
    L = [_thin(np.asarray(l)) for l in L]; V, E, seen = [], [], {}
    def vid(p):
        k = tuple(np.round(p, 3)); 
        if k not in seen: seen[k] = len(V); V.append(tuple(map(float, p)))
        return seen[k]
    for l in L:
        ids = [vid(p) for p in l]
        E += [(a, b) for a, b in zip(ids, ids[1:]) if a != b]
    E = list({tuple(sorted(e)) for e in E}); me = bpy.data.meshes.new(name); me.from_pydata(V, E, [])
    m = bpy.data.materials.get('ink') or bpy.data.materials.new('ink'); m.diffuse_color = (.02, .06, .14, 1); me.materials.append(m)
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob

def reset_scene_keep_materials():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for me in list(bpy.data.meshes): bpy.data.meshes.remove(me)

def camera_views(sc, lo, hi, views, size, stem, ortho=True, target=None, span=None):
    os.makedirs(os.path.dirname(stem), exist_ok=True); c = np.array(target) if target is not None else (lo+hi)/2
    cam = bpy.data.cameras.new('cam'); co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
    cam.type = 'ORTHO' if ortho else 'PERSP'; cam.clip_end = 1e5; cam.clip_start = 1; cam.lens = 70
    sc.render.engine = 'BLENDER_WORKBENCH'; sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'MATERIAL'
    sh.show_cavity = True; sh.cavity_type = 'BOTH'; sh.show_object_outline = True; sh.object_outline_color = (.05, .1, .2); sh.show_shadows = False
    sc.display.render_aa = '8'; sc.render.resolution_x, sc.render.resolution_y = size; sc.render.film_transparent = False
    w = sc.world or bpy.data.worlds.new('w'); sc.world = w; w.color = (.80, .82, .82); sc.view_settings.view_transform = 'Standard'
    corners = np.array([[x, y, z] for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]); files = []
    for name, turn, tilt in views:
        a, b = math.radians(turn), math.radians(tilt); d = np.array([math.sin(a)*math.cos(b), -math.cos(a)*math.cos(b), math.sin(b)])
        q = Vector(-d).to_track_quat('-Z', 'Y'); co.rotation_mode = 'QUATERNION'; co.rotation_quaternion = q
        R = np.array(q.to_matrix()); L = (corners - c) @ R; ex = np.abs(L[:, 0]).max()*2.12; ey = np.abs(L[:, 1]).max()*2.12; asp = size[0]/size[1]
        k = span or max(ex, ey*asp) if asp >= 1 else span or max(ex/asp, ey)
        cam.ortho_scale = k; dist = 4000 if ortho else k*2.3; co.location = Vector(c + d*dist)
        f = f"{stem}_{name}.png"; sc.render.filepath = f; bpy.ops.render.render(write_still=True); files.append(f)
    return files

def drop(shape, x, y, z0=5000):
    """Where a plumb line at (x, y) first touches a shape: returns the point and the surface normal."""
    if not hasattr(shape, '_tree'): shape._tree = BVHTree.FromPolygons([Vector(v) for v in shape.v], shape.f)
    p, n, *_ = shape._tree.ray_cast(Vector((x, y, z0)), Vector((0, 0, -1)))
    if p is None: raise ValueError(f'nothing under {x},{y}')
    return np.array(p), np.array(n if n.z > 0 else -n)

def face(shape, x, z, y0=-5000):
    """Where a level line from the front, at (x, z), first touches a shape: for things that grow on a wall."""
    if not hasattr(shape, '_tree'): shape._tree = BVHTree.FromPolygons([Vector(v) for v in shape.v], shape.f)
    p, n, *_ = shape._tree.ray_cast(Vector((x, y0, z)), Vector((0, 1, 0)))
    if p is None: raise ValueError(f'nothing in front at {x},{z}')
    return np.array(p), np.array(n if n.y < 0 else -n)

def stand(shape, p, n=(0, 0, 1), lean=.6, sink=3, turn=0):
    """Plant a shape at p, leaning part of the way toward the surface normal, like a coral growing on rock."""
    v = Vector((0, 0, 1)).lerp(Vector(n), lean).normalized(); q = Vector((0, 0, 1)).rotation_difference(v).to_matrix().to_4x4()
    return shape.move(z=-sink).xf(Matrix.Translation(Vector(p)) @ q @ Matrix.Rotation(math.radians(turn), 4, 'Z'))

def run(asm, argv=None):
    """Shared command line: `-- export`, `-- check [explode]`. With no arguments it does both."""
    import sys
    a = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else (argv or ['check', 'export'])
    if 'check' in a:
        e = float(a[a.index('check')+1]) if len(a) > a.index('check')+1 and a[a.index('check')+1].replace('.', '').isdigit() else 0
        for f in asm.check([('iso', 32, 24), ('front', 0, 8)], e, tag=f'_x{int(e*100)}'): print('IMG', f)
    if 'export' in a: asm.export()

"""K76's own creature: a black horned serpent, sculpted in code and path traced with Cycles.
blender -b --factory-startup -P scripts/blender/serpent.py -- out.png [width] [samples] [cell]"""
import bpy, sys, math, time
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

a = sys.argv[sys.argv.index('--') + 1:]
OUT, WIDTH, SPP, CELL = a[0], int(a[1]) if len(a) > 1 else 800, int(a[2]) if len(a) > 2 else 32, float(a[3]) if len(a) > 3 else .035
rng = np.random.default_rng(76)
t0 = time.time()
V = lambda *p: np.array(p, float)

# ---------- signed distance helpers (y is mirrored) ----------
def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def ell(p, c, r):
    q = p - V(*c); r = V(*r); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def cone(p, a, b, ra, rb, flat=1.):
    a, b = V(*a), V(*b); s = V(1, 1, 1 / flat); q, d = (p - a) * s, (b - a) * s
    t = np.clip((q @ d) / (d @ d), 0, 1); return np.linalg.norm(q - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)

EYE, ER = V(.42, .60, .30), .235
NECK = [V(-.9, 0, -.1), V(-1.75, 0, -.25), V(-2.45, 0, -.95), V(-2.55, 0, -1.95), V(-2.1, 0, -3.0), V(-1.6, 0, -4.4)]
NR = [.80, .82, .92, 1.05, 1.2, 1.35]
def mouth_z(x): return -.33 + .05 * np.sin(x * 2.6 + .4) - .10 * np.clip(-x, 0, 2)

def sdf(p0):
    p = p0.copy(); p[..., 1] = np.abs(p[..., 1]); x, y, z = p[..., 0], p[..., 1], p[..., 2]
    d = ell(p, (-.65, 0, .16), (1.05, .80, .62))
    d = smin(d, cone(p, (-.1, 0, .05), (2.05, 0, -.12), .66, .37, .82), .30)
    d = smin(d, ell(p, (-.72, .56, -.30), (.72, .40, .50)), .22)               # jaw muscle
    d = smin(d, cone(p, (-.8, .42, -.58), (1.9, .10, -.50), .27, .21), .13)     # lower jaw
    d = smin(d, cone(p, (1.05, .40, .33), (-.55, .84, .68), .13, .23), .10)     # brow
    d = smin(d, cone(p, (.55, .62, .02), (-.75, .92, .02), .10, .20), .10)      # cheekbone
    d = smin(d, cone(p, (1.0, .20, .40), (2.05, .17, .17), .09, .11), .12)      # snout ridge
    d = smin(d, ell(p, (2.12, .20, .06), (.20, .15, .15)), .10)
    d = smax(d, -ell(p, (1.25, .62, .10), (.75, .16, .15)), .16)                # hollow under the snout ridge
    n = 1e9
    for i in range(len(NECK) - 1): n = smin(n, cone(p, NECK[i], NECK[i + 1], NR[i], NR[i + 1]), .2)
    d = smin(d, n, .32)
    d = smax(d, -ell(p, (2.22, .27, .09), (.085, .05, .045)), .05)              # nostril
    d = smax(d, -(np.linalg.norm(p - EYE - V(.03, .10, 0), axis=-1) - ER * 1.02), .07)
    ang = p - EYE                                                              # eyelids
    lid = np.sqrt((np.sqrt(ang[..., 0] ** 2 * .72 + ang[..., 2] ** 2 * 1.5) - .235) ** 2 + (ang[..., 1] - .115 + .25 * ang[..., 0] ** 2) ** 2) - .042
    d = smin(d, lid, .05)
    m = np.where((x > -.75), np.abs(z - mouth_z(x)) - .012, 1)                  # lip line
    d = smax(d, -np.maximum(m, -(d + .16)), .045)
    # folds behind the jaw and slow muscle
    d = d + .022 * np.sin(x * 9 + z * 3) * np.exp(-((x + 1.5) / .5) ** 2) + .012 * np.sin(x * 4 + 1) * np.sin(z * 5) * np.sin(y * 4 + 1)
    return d

# ---------- surface nets ----------
def mesh_sdf(f, lo, hi, h):
    ax = [np.arange(l, u, h) for l, u in zip(lo, hi)]; n = [len(k) for k in ax]
    D = np.empty(n, np.float32); Y, Z = np.meshgrid(ax[1], ax[2], indexing='ij')
    for i in range(0, n[0], 8):
        X = ax[0][i:i + 8]; P = np.empty((len(X), n[1], n[2], 3)); P[..., 0] = X[:, None, None]; P[..., 1] = Y; P[..., 2] = Z; D[i:i + 8] = f(P)
    S = D < 0; c = np.zeros([k - 1 for k in n], np.int8)
    for o in np.ndindex(2, 2, 2): c += S[o[0]:n[0] - 1 + o[0], o[1]:n[1] - 1 + o[1], o[2]:n[2] - 1 + o[2]]
    cell = np.argwhere((c > 0) & (c < 8)); idx = -np.ones(c.shape, np.int64); idx[tuple(cell.T)] = np.arange(len(cell))
    acc, cnt = np.zeros((len(cell), 3)), np.zeros(len(cell))
    cs = [np.array(o) for o in np.ndindex(2, 2, 2)]
    for A in cs:
        for ax_ in range(3):
            if A[ax_]: continue
            B = A.copy(); B[ax_] = 1; da, db = D[tuple((cell + A).T)], D[tuple((cell + B).T)]; w = (da < 0) != (db < 0)
            t = da[w] / (da[w] - db[w]); q = np.tile(A.astype(float), (w.sum(), 1)); q[:, ax_] = t; acc[w] += q; cnt[w] += 1
    verts = (cell + acc / cnt[:, None]) * h + V(*lo); faces = []
    for k in range(3):
        u, v = (k + 1) % 3, (k + 2) % 3; s0 = [slice(None)] * 3; s1 = [slice(None)] * 3; s0[k] = slice(0, -1); s1[k] = slice(1, None)
        e = np.argwhere(S[tuple(s0)] != S[tuple(s1)]); e = e[(e[:, u] > 0) & (e[:, v] > 0) & (e[:, u] < n[u] - 1) & (e[:, v] < n[v] - 1)]
        du, dv = np.eye(3, dtype=int)[u], np.eye(3, dtype=int)[v]
        q = np.stack([idx[tuple(g.T)] for g in (e - du - dv, e - dv, e, e - du)], 1); neg = ~S[tuple(e.T)]; q[neg] = q[neg][:, ::-1]; faces.append(q)
    return verts, np.concatenate(faces)

def obj(name, v, f, mat, smooth=True):
    m = bpy.data.meshes.new(name); m.vertices.add(len(v)); m.vertices.foreach_set('co', np.asarray(v, np.float32).ravel())
    f = np.asarray(f); k = f.shape[1]; m.loops.add(f.size); m.loops.foreach_set('vertex_index', f.ravel().astype(np.int32))
    m.polygons.add(len(f)); m.polygons.foreach_set('loop_start', np.arange(0, f.size, k, dtype=np.int32)); m.update(calc_edges=True); m.validate()
    if smooth: m.polygons.foreach_set('use_smooth', np.ones(len(m.polygons), bool))
    o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o); m.materials.append(mat); return o

# ---------- materials ----------
def material(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; return m, nt, nt.nodes['Principled BSDF']
def link(nt, a, b): nt.links.new(a, b)
def noise(nt, scale, detail=6, rough=.6, co=None):
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough
    if co is None: co = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
    link(nt, co, n.inputs['Vector']); return n.outputs['Fac']
def ramp(nt, src, lo, hi, a, b):
    r = nt.nodes.new('ShaderNodeMapRange'); link(nt, src, r.inputs[0])
    for i, v in enumerate((lo, hi, a, b)): r.inputs[i + 1].default_value = v
    return r.outputs[0]
def bump(nt, bsdf, layers):
    prev = None
    for src, s, d in layers:
        b = nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = s; b.inputs['Distance'].default_value = d; link(nt, src, b.inputs['Height'])
        if prev: link(nt, prev, b.inputs['Normal'])
        prev = b.outputs[0]
    link(nt, prev, bsdf.inputs['Normal'])
def skin(name, col, r0, r1, coat):
    m, nt, b = material(name); b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Specular IOR Level'].default_value = .55
    link(nt, ramp(nt, noise(nt, 5), .35, .68, r0, r1), b.inputs['Roughness'])
    link(nt, ramp(nt, noise(nt, 2.2), .42, .62, 0, coat), b.inputs['Coat Weight']); b.inputs['Coat Roughness'].default_value = .07
    bump(nt, b, [(noise(nt, 26, 8, .7), .35, .02), (noise(nt, 120, 4), .25, .004)]); return m
M_SCALE = skin('scale', (.0075, .0078, .0085), .20, .52, .8)
M_BASE = skin('hide', (.004, .004, .0045), .35, .7, .3)
M_HORN, nt, b = material('horn'); b.inputs['Base Color'].default_value = (.006, .0056, .0055, 1); b.inputs['Specular IOR Level'].default_value = .22; link(nt, ramp(nt, noise(nt, 9), .3, .7, .28, .6), b.inputs['Roughness']); bump(nt, b, [(noise(nt, 14, 8, .7), .5, .03), (noise(nt, 70, 5), .4, .008)])

# ---------- body ----------
v, f = mesh_sdf(sdf, (-4.1, -1.65, -4.6), (2.6, 1.65, 1.2), CELL)
body = obj('body', v, f, M_BASE); print('body', len(v), round(time.time() - t0, 1), flush=True)

def grad(p, e=.012):
    g = np.stack([sdf(p + e * k) - sdf(p - e * k) for k in np.eye(3)], -1); return g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)

# ---------- scales: every one is a real keeled plate, laid like roof tiles ----------
def scale_size(p):
    x, y, z = p.T; y = np.abs(y); s = np.interp(x + .25 * np.minimum(z + .4, 0), [-2.6, -1.4, -.5, .6, 1.6, 2.2], [.215, .165, .115, .078, .062, .046])
    s = np.where(z < -1.2, np.maximum(s, .2), s)
    de = np.linalg.norm(np.stack([x, y, z], -1) - EYE - V(0, .1, 0), axis=-1); s = np.minimum(s, .036 + .16 * np.clip(de - .24, 0, 1))
    lip = np.abs(z - mouth_z(x)); return np.where((x > -.7) & (lip < .16), np.maximum(s * .9, .06), s)
tri = v[f[:, [0, 1, 2]]]; area = np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1)
cen = v[f].mean(1); dens = area / scale_size(cen) ** 2; N = int(dens.sum() * 17)
pick = rng.choice(len(f), N, p=dens / dens.sum()); w = rng.random((N, 2)); q = v[f[pick]]
P = (q[:, 0] * (1 - w[:, :1]) + q[:, 1] * w[:, :1]) * (1 - w[:, 1:]) + (q[:, 3] * (1 - w[:, :1]) + q[:, 2] * w[:, :1]) * w[:, 1:]
Z = scale_size(P); grid, keep, G = {}, [], .22
for i in range(N):
    p, r = P[i], Z[i] * .67; c = tuple((p // G).astype(int)); ok = True
    for o in np.ndindex(3, 3, 3):
        for j in grid.get((c[0] + o[0] - 1, c[1] + o[1] - 1, c[2] + o[2] - 1), ()):
            d = P[j] - p
            if d @ d < r * r: ok = False; break
        if not ok: break
    if ok: grid.setdefault(c, []).append(i); keep.append(i)
P, Z = P[keep], Z[keep]; n = grad(P); P = P - n * sdf(P)[:, None]
de = np.linalg.norm(np.stack([P[:, 0], np.abs(P[:, 1]), P[:, 2]], -1) - EYE - V(.0, .06, 0), axis=1)
inlip = (P[:, 0] > -.75) & (np.abs(P[:, 2] - mouth_z(P[:, 0])) < .035)
ok = (de > ER * 1.02) & ~inlip & (np.linalg.norm(np.stack([P[:, 0], np.abs(P[:, 1]), P[:, 2]], -1) - V(2.2, .29, .09), axis=1) > .085)
P, Z, n = P[ok], Z[ok], n[ok]
# flow: scales point from the nose back along the neck
path = np.array([V(2.4, 0, 0)] + NECK); seg = path[1:] - path[:-1]; seg /= np.linalg.norm(seg, axis=1, keepdims=True); mid = (path[1:] + path[:-1]) / 2
wt = np.exp(-((P[:, None] - mid[None]) ** 2).sum(-1) / .8) + 1e-9; T = wt @ seg
T += rng.normal(0, .05, T.shape); T -= n * (T * n).sum(1, keepdims=True); T /= np.linalg.norm(T, axis=1, keepdims=True); B = np.cross(n, T)
U, R = 9, 7; uu, vv = np.meshgrid(np.linspace(-1, 1, U), np.linspace(0, 1, R)); uu, vv = uu.ravel(), vv.ravel()
wd = np.sin(np.pi * np.clip(vv * .80 + .16, 0, 1)) ** .62 * (1 - .10 * vv)                       # shield outline
lx, ly = (vv - .42) * 1.60, uu * wd * .66
lz = .055 + .20 * vv ** 1.3 - .17 * np.abs(uu) ** 2.4 + .10 * np.exp(-(uu / .17) ** 2) * np.sin(np.pi * np.clip(vv * .95, 0, 1)); lz = np.where((vv > .99) | (np.abs(uu) > .99), lz - .16, lz)
sf = np.array([[r * U + c, r * U + c + 1, (r + 1) * U + c + 1, (r + 1) * U + c] for r in range(R - 1) for c in range(U - 1)])[:, ::-1]
jt = rng.normal(1, .06, (len(P), 3)); lift = rng.normal(0, .018, (len(P), 1)); flat = np.interp(P[:, 0], [1.2, 2.1], [1, .55])[:, None]
SV = P[:, None] + Z[:, None, None] * (T[:, None] * (lx * jt[:, :1])[..., None] + B[:, None] * (ly * jt[:, 1:2])[..., None] + n[:, None] * (lz * jt[:, 2:] * flat + lift * vv - .03)[..., None])
SV = SV.reshape(-1, 3); SF = (sf[None] + (np.arange(len(P)) * U * R)[:, None, None]).reshape(-1, 4)
so = obj('scales', SV, SF, M_SCALE); print('scales', len(P), round(time.time() - t0, 1), flush=True)

# ---------- horns and spines ----------
def horn(pts, r0, ridges, name, segs=140, ring=36):
    pts = np.array(pts, float); t = np.linspace(0, 1, segs); k = len(pts) - 1
    C = sum(math.comb(k, i) * (t ** i * (1 - t) ** (k - i))[:, None] * pts[i] for i in range(k + 1))
    d = np.gradient(C, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); up = np.cross(d, V(0, 1, 0)); up /= np.linalg.norm(up, axis=1, keepdims=True); si = np.cross(d, up)
    rad = r0 * (1 - t) ** .8 * (1 + .10 * np.abs(np.sin(t ** .8 * math.pi * ridges)) ** .5 * (1 - t)) + .002; th = np.linspace(0, 2 * math.pi, ring, endpoint=False)
    vs = C[:, None] + rad[:, None, None] * (np.cos(th)[None, :, None] * up[:, None] + .78 * np.sin(th)[None, :, None] * si[:, None])
    fs = [[i * ring + j, i * ring + (j + 1) % ring, (i + 1) * ring + (j + 1) % ring, (i + 1) * ring + j] for i in range(segs - 1) for j in range(ring)]
    obj(name, vs.reshape(-1, 3), np.array(fs), M_HORN)
for s in (1, -1):
    horn([(-.65, .56 * s, .55), (-1.5, .85 * s, 1.25), (-2.7, 1.25 * s, 1.35), (-3.5, 1.15 * s, 2.25)], .25, 17, 'horn')
    horn([(-.95, .80 * s, .12), (-1.5, 1.10 * s, .35), (-2.1, 1.35 * s, .25), (-2.5, 1.35 * s, .55)], .15, 11, 'horn2')
    horn([(-1.0, .84 * s, -.38), (-1.45, 1.10 * s, -.35), (-1.8, 1.25 * s, -.55), (-2.1, 1.25 * s, -.45)], .115, 9, 'horn3')
    for i, (x, y, z, l) in enumerate([(.55, .60, .56, .15), (.18, .70, .63, .22), (-.2, .78, .70, .30)]): horn([(x, y * s, z), (x - l * .5, (y + .06) * s, z + l * .55), (x - l * 1.4, (y + .08) * s, z + l * .7)], .06 + l * .13, 5, 'brow', 40, 20)
    for i, (x, y, z, l) in enumerate([(1.1, .30, -.70, .13), (.6, .38, -.76, .18), (.05, .46, -.82, .24), (-.5, .54, -.84, .30)]): horn([(x, y * s, z), (x - l * .5, y * s, z - l * .6), (x - l * 1.5, (y + .04) * s, z - l * .8)], .045 + l * .12, 4, 'chin', 40, 20)
bv = BVHTree.FromPolygons(v.tolist(), f.tolist())
for i, t in enumerate(np.linspace(0, 1, 15)):
    s = t * (len(NECK) - 2) ; k = min(int(s), len(NECK) - 2); c = NECK[k] + (NECK[k + 1] - NECK[k]) * (s - k); d = NECK[k + 1] - NECK[k]; d = d / np.linalg.norm(d); u = np.cross(V(0, 1, 0), d); u = u if u @ V(-1, 0, 1) > 0 else -u
    h = bv.ray_cast(Vector(c + u * 3), Vector(-u))
    if h[0]: p = np.array(h[0]) - u * .06; l = .34 + .3 * math.sin(math.pi * min(1, t * 1.3 + .1)); horn([p, p + u * l * .6 + d * .1, p + u * l + d * l * .8], .12, 6, 'spine', 50, 20)

# ---------- eyes ----------
M_EYE, nt, b = material('eye'); co = nt.nodes.new('ShaderNodeTexCoord').outputs['Object']; sep = nt.nodes.new('ShaderNodeSeparateXYZ'); link(nt, co, sep.inputs[0])
def math_(op, x, y=None):
    m = nt.nodes.new('ShaderNodeMath'); m.operation = op
    for i, q in enumerate((x, y)):
        if q is None: continue
        if isinstance(q, (int, float)): m.inputs[i].default_value = q
        else: link(nt, q, m.inputs[i])
    return m.outputs[0]
X, Yy = sep.outputs[0], sep.outputs[1]                       # eye object looks along its +Z
rad = math_('SQRT', math_('ADD', math_('POWER', X, 2), math_('POWER', Yy, 2)))
slit = math_('ADD', math_('POWER', math_('DIVIDE', math_('ABSOLUTE', X), .15), 1.3), math_('POWER', math_('DIVIDE', math_('ABSOLUTE', Yy), .66), 2))
st = nt.nodes.new('ShaderNodeCombineXYZ'); link(nt, math_('MULTIPLY', math_('ARCTAN2', Yy, X), 9), st.inputs[0]); link(nt, math_('MULTIPLY', rad, 1.6), st.inputs[1])
fib = noise(nt, 3.2, 8, .72, st.outputs[0])
cr = nt.nodes.new('ShaderNodeValToRGB'); link(nt, math_('ADD', math_('MULTIPLY', rad, .62), math_('MULTIPLY', math_('SUBTRACT', fib, .28), .95)), cr.inputs[0]); e = cr.color_ramp.elements
e[0].position, e[0].color = .28, (.95, .50, .07, 1); e[1].position, e[1].color = .86, (.035, .008, .002, 1); k = e.new(.52); k.color = (.62, .19, .015, 1)
mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; link(nt, ramp(nt, slit, .82, 1.02, 1, 0), mx.inputs[0]); link(nt, cr.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (.001, .001, .001, 1)
link(nt, mx.outputs[2], b.inputs['Base Color']); link(nt, mx.outputs[2], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .05
b.inputs['Roughness'].default_value = .35; b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .015; b.inputs['Coat IOR'].default_value = 1.45
for s in (1, -1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=64, radius=1, location=(EYE[0], (EYE[1] - .015) * s, EYE[2])); o = bpy.context.object; o.scale = (ER,) * 3; o['eye'] = 1; bpy.ops.object.shade_smooth()
    o.rotation_euler = Vector((.42, 1 * s, .04)).to_track_quat('Z', 'Y').to_euler(); o.data.materials.append(M_EYE); o.name = 'eye'

# eyelids: two thick folds wrapped round the eyeball, leaving an almond opening
def lids(s, q, c, open_=1.):
    for up in (1, -1):
        A, K = 90, 46; al = np.linspace(-1.42, 1.42, A); k = np.linspace(0, 1, K); a_, k_ = np.meshgrid(al, k)
        shut = -.16 * np.cos(a_); edge = (up * (.27 if up > 0 else .43) * open_ + (1 - open_) * shut) * np.cos(np.clip(a_ * 1.18, -1.57, 1.57)) ** .9 + .10 * a_ * s; ph = edge + up * k_ ** 1.2 * 1.35
        rad = 1.01 + .085 * np.sin(np.pi * np.clip(k_ * 6, 0, .5)) - .06 * k_ + (.26 * np.exp(-((k_ - .46) / .24) ** 2) if up > 0 else .05 * np.exp(-((k_ - .4) / .2) ** 2))
        d = np.stack([np.sin(a_), np.cos(a_) * np.sin(ph), np.cos(a_) * np.cos(ph)], -1) * rad[..., None] * ER
        M = np.array(q.to_matrix()); vs = d.reshape(-1, 3) @ M.T + np.array(c)
        obj('lid', vs, np.array([[i * A + j, i * A + j + 1, (i + 1) * A + j + 1, (i + 1) * A + j] for i in range(K - 1) for j in range(A - 1)]), M_LID)
        g = vs.reshape(K, A, 3); gk, ga = np.gradient(g, axis=0), np.gradient(g, axis=1); gn = np.cross(gk, ga); gn /= np.linalg.norm(gn, axis=-1, keepdims=True) + 1e-9
        gn *= np.sign(((g - np.array(c)) * gn).sum(-1, keepdims=True)); rg = np.random.default_rng(5); sel = []
        for row, i in enumerate(range(3, K - 2, 3)):                                 # rows of small scales, staggered like the rest
            m = 21 + row // 2; sel += [(i, int(np.clip((j + .5 * (row % 2)) / m * (A - 1) + rg.normal(0, .5), 2, A - 3))) for j in range(1, m)]
        ii, jj = np.array(sel).T; T_ = gk[ii, jj]; T_ = T_ / (np.linalg.norm(T_, axis=1, keepdims=True) + 1e-9); N_ = gn[ii, jj]; B_ = np.cross(N_, T_); z_ = (.021 + .022 * ii / K) * rg.normal(1, .1, len(ii))
        L = g[ii, jj][:, None] + z_[:, None, None] * (T_[:, None] * lx[None, :, None] + B_[:, None] * (ly * 1.25)[None, :, None] + N_[:, None] * (lz * .8)[None, :, None])
        obj('lidscale', L.reshape(-1, 3), (sf[None] + (np.arange(len(ii)) * U * R)[:, None, None]).reshape(-1, 4), M_SCALE)
M_LID = skin('lid', (.0025, .0025, .003), .3, .6, .7)
def set_lids(open_):
    for o in [o for o in bpy.data.objects if o.name.startswith('lid')]: bpy.data.objects.remove(o)
    for s in (1, -1): lids(s, Vector((.42, 1 * s, .04)).to_track_quat('Z', 'Y'), (EYE[0], (EYE[1] - .015) * s, EYE[2]), open_)
set_lids(1)

# ---------- light, camera, render ----------
sc = bpy.context.scene
for o in list(sc.objects):
    if o.type in ('LIGHT', 'CAMERA') or o.name.startswith('Cube'): bpy.data.objects.remove(o)
def area(name, loc, to, size, power, col=(1, 1, 1), sy=None):
    l = bpy.data.lights.new(name, 'AREA'); l.energy, l.color, l.size = power, col, size
    if sy: l.shape = 'RECTANGLE'; l.size_y = sy
    o = bpy.data.objects.new(name, l); o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
area('rim', (-3.5, 3.2, 5.2), (0, 0, 0), 1.1, 2300, (.90, .95, 1), 3.5)
area('front rim', (5.2, -3.2, 2.6), (.6, 0, 0), .6, 620, (.92, .96, 1), 3)
area('key', (2.6, 6.2, 3.4), (.2, .3, 0), 1.0, 105, (1, .97, .92))
area('under', (1.5, 4.0, -4.5), (0, 0, -.6), 2.5, 30, (.85, .92, 1))
w_ = bpy.data.worlds.new('w'); sc.world = w_; w_.use_nodes = True; w_.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
cam = bpy.data.cameras.new('cam'); co_ = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co_); sc.camera = co_
import os
ex = eval(os.environ.get('CAM', '(8.6,7.6,.55,-.25,0,-.25,84)'))
co_.location = ex[:3]; tgt = Vector(ex[3:6]); co_.rotation_euler = (tgt - co_.location).to_track_quat('-Z', 'Y').to_euler()
cam.lens = ex[6]; cam.dof.use_dof = True; cam.dof.focus_distance = (Vector(EYE) + Vector((.3, .1, 0)) - co_.location).length; cam.dof.aperture_fstop = .9
r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = WIDTH, int(WIDTH * .9); r.film_transparent = False
c = sc.cycles; c.device = 'CPU'; c.samples = SPP; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 5; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.sample_clamp_indirect = 4
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - High Contrast'
r.image_settings.file_format = 'PNG'; sc.cycles.seed = 7
if os.environ.get('CROP'): r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = eval(os.environ['CROP'])
def shot(path): r.filepath = path; bpy.ops.render.render(write_still=True); print('done', path, round(time.time() - t0, 1), flush=True)
if not os.environ.get('FINAL'): shot(OUT)
else:
    # layers for the website: each light group alone, two blink poses (eye area only), and depth
    from bpy_extras.object_utils import world_to_camera_view
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; sc.view_settings.exposure = -1
    groups = {'rim': ['rim'], 'face': ['front rim', 'key', 'under']}
    def only(g):
        for o in sc.objects:
            if o.type == 'LIGHT': o.hide_render = o.name not in groups[g]
    bpy.context.view_layer.update(); e = world_to_camera_view(sc, co_, Vector((EYE[0], EYE[1] + .2, EYE[2]))); print('EYE', e.x, 1 - e.y, flush=True)
    if not os.environ.get('SKIP_MAIN'):
        for g in groups: only(g); shot(f'{OUT}/{g}.png')
    r.use_border = True; r.use_crop_to_border = True; k = .075; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = e.x - k, e.x + k, e.y - k, e.y + k
    for nm, op in (('half', .45), ('shut', 0.)):
        set_lids(op)
        for g in groups: only(g); shot(f'{OUT}/{g}-{nm}.png')
    set_lids(1); r.use_border = False; vl = sc.view_layers[0]; vl.use_pass_z = True; c.samples = 1; c.use_denoising = False
    sc.use_nodes = True; n_ = sc.node_tree; rl = n_.nodes['Render Layers']; mr = n_.nodes.new('CompositorNodeMapRange'); D0 = co_.location.length
    for i, q in enumerate((D0 - 2.6, D0 + 4, 1, 0)): mr.inputs[i + 1].default_value = q
    mr.use_clamp = True; n_.links.new(rl.outputs['Depth'], mr.inputs[0]); n_.links.new(mr.outputs[0], n_.nodes['Composite'].inputs[0])
    sc.view_settings.view_transform = 'Raw'; sc.view_settings.exposure = 0; cam.dof.use_dof = False; r.image_settings.color_mode = 'BW'; shot(f'{OUT}/depth.png')

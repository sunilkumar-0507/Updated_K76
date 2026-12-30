"""K76 hero: the logo cut into blades that ripple apart and lock back into the mark.

  python scripts/blender/monolith.py <out folder> [samples] [scale %] [frames, e.g. 0,60 or 0-239]

Needs `pip install bpy shapely`. Finished frames are skipped, so a stopped render can be resumed.
"""
import math, os, re, sys
import bpy
from mathutils import Vector
from shapely.geometry import Polygon, box

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT = os.path.abspath(args[0])
SAMPLES = int(args[1]) if len(args) > 1 else 14
SCALE = int(args[2]) if len(args) > 2 else 100
FRAMES = 240  # 8 s at 30 fps, seamless
W, H = 1200, 1000
if len(args) > 3:
    todo = range(*(lambda a, b: (a, b + 1))(*map(int, args[3].split('-')))) if '-' in args[3] else [int(f) for f in args[3].split(',')]
else:
    todo = range(FRAMES)

# ---------- the logo, read from the same path the site uses ----------
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/logo-path.js')).read()
path = re.search(r"LOGO_PATH = '([^']+)'", src).group(1)


def rings(d):
    out, cur, p = [], [], (0, 0)
    for cmd, body in re.findall(r'([MHVLCSAZ])([^MHVLCSAZ]*)', d):
        n = [float(v) for v in re.findall(r'-?[\d.]+', body)]
        if cmd == 'S':  # smooth curve: mirror the last control point
            n, cmd = [2 * p[0] - ctrl[0], 2 * p[1] - ctrl[1], *n], 'C'
        if cmd == 'M':
            cur = [(n[0], n[1])]
            n = n[2:]
            cmd = 'L'
            p = cur[-1]
        if cmd == 'Z':
            out.append(cur)
        elif cmd == 'H':
            cur.append((n[0], p[1]))
        elif cmd == 'V':
            cur.append((p[0], n[0]))
        elif cmd == 'L':
            cur += list(zip(n[::2], n[1::2]))
        elif cmd == 'C':
            for i in range(0, len(n), 6):
                a, b, c, e = p, n[i:i + 2], n[i + 2:i + 4], n[i + 4:i + 6]
                for s in range(1, 25):
                    t = s / 24
                    cur.append(tuple((1 - t) ** 3 * a[k] + 3 * (1 - t) ** 2 * t * b[k] + 3 * (1 - t) * t * t * c[k] + t ** 3 * e[k] for k in (0, 1)))
                p, ctrl = cur[-1], c
        elif cmd == 'A':  # only the two half circles at the ends of the counter of the 6
            r, end = n[0], (n[5], n[6])
            cy, side = (p[1] + end[1]) / 2, (-1 if end[1] > p[1] else 1)
            for s in range(1, 25):
                t = math.pi * s / 24
                cur.append((p[0] + side * r * math.sin(t), cy + (p[1] - cy) * math.cos(t)))
        p = cur[-1] if cur else p
    return out


logo = None
for r in rings(path):
    g = Polygon(r).buffer(0)
    logo = g if logo is None else logo.symmetric_difference(g)

# ---------- scene ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def material(name, color, rough, coat=0.0, metal=0.0, spec=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    for k, v in {'Base Color': (*color, 1), 'Roughness': rough, 'Coat Weight': coat, 'Coat Roughness': .04, 'Metallic': metal, 'Specular IOR Level': spec}.items():
        b.inputs[k].default_value = v
    return m


white = material('white', (.9, .9, .9), .42, .25)
black = material('black', (.012, .012, .012), .2, .6)
floor = material('floor', (.002, .002, .002), .13)

U, CX, BASE = .01, 696, 420
PITCH, GAP, DEPTH, BEVEL = 16.4, 1.3, 2.1, .009
root = bpy.data.objects.new('root', None)
sc.collection.objects.link(root)
blades = []
x0, x1 = logo.bounds[0], logo.bounds[2]
count = round((x1 - x0) / PITCH)
step = (x1 - x0) / count
for i in range(count):
    a = x0 + i * step
    cut = logo.intersection(box(a + GAP / 2, 0, a + step - GAP / 2, 500))
    cu = bpy.data.curves.new(f'blade{i}', 'CURVE')
    cu.dimensions, cu.fill_mode = '2D', 'BOTH'
    cu.extrude, cu.bevel_depth, cu.bevel_resolution, cu.offset = DEPTH / 2 - BEVEL, BEVEL, 2, -BEVEL
    for poly in getattr(cut, 'geoms', [cut]):
        if poly.geom_type != 'Polygon' or poly.area < 60:
            continue
        for ring in (poly.exterior, *poly.interiors):
            pts = list(ring.simplify(.02).coords)[:-1]
            sp = cu.splines.new('POLY')
            sp.points.add(len(pts) - 1)
            sp.use_cyclic_u = True
            for q, (x, y) in zip(sp.points, pts):
                q.co = ((x - CX) * U, (BASE - y) * U, 0, 1)
    if not cu.splines:
        continue
    tmp = bpy.data.objects.new('t', cu)
    sc.collection.objects.link(tmp)
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp)
    me.materials.clear()
    me.materials.append(black)
    me.materials.append(white)
    for f in me.polygons:
        f.use_smooth = False
        f.material_index = 1 if f.normal.z > .3 else 0
    ob = bpy.data.objects.new(f'blade{i}', me)
    ob.rotation_euler = (math.pi / 2, 0, 0)  # logo stands up and faces -Y
    ob.parent = root
    sc.collection.objects.link(ob)
    blades.append((ob, i / (count - 1)))

root.rotation_euler = (0, 0, math.radians(-33))
bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.03))
ground = bpy.context.object
ground.data.materials.append(floor)


# the lamps light the blades only, so the floor carries nothing but their reflection
blades_only = bpy.data.collections.new('blades_only')
blades_only.objects.link(ground)
blades_only.collection_objects[0].light_linking.link_state = 'EXCLUDE'


def area(name, loc, target, size, power):
    li = bpy.data.lights.new(name, 'AREA')
    li.shape, li.size, li.size_y, li.energy = 'RECTANGLE', *size, power
    ob = bpy.data.objects.new(name, li)
    ob.location = loc
    ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    ob.visible_camera = False
    ob.light_linking.receiver_collection = blades_only
    sc.collection.objects.link(ob)
    return ob


key = area('key', (6, -11, 7), (2.5, 0, 1.5), (3, 5), 1500)
rim = area('rim', (7, 11, 7), (0, 0, 2), (12, 1.6), 1500)
side = area('side', (15, -3, 4), (0, 0, 2), (1.2, 7), 500)
fill = area('fill', (-12, -9, 6), (-3, 0, 2), (2, 6), 420)
top = area('top', (0, 1, 12), (0, 0, 0), (14, .9), 500)

w = bpy.data.worlds.new('w')
sc.world = w
w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
sc.collection.objects.link(cam)
sc.camera = cam
cam.data.lens = 53
CAM, AIM = Vector((1.5, -22, 6.2)), Vector((.25, 0, 1.15))

# ---------- motion: one wave runs through the blades, then everything locks ----------
smooth = lambda x: (lambda c: c * c * c * (c * (c * 6 - 15) + 10))(min(1, max(0, x)))


def pose(f):
    t = f / FRAMES
    for ob, u in blades:
        p = (t - .05 - .30 * u) / .58  # left blades leave first; all are home by .93
        env = smooth(p / .42) * smooth((1 - p) / .42)
        ob.location.y = env * (2.3 * math.sin(2 * math.pi * (1.15 * p - .55 * u)) + .7 * math.sin(2 * math.pi * (2.3 * u + p)))
    a = math.cos(2 * math.pi * t)  # camera and key come to rest where the loop joins
    cam.location = CAM + Vector((-1.2 * a, 0, .35 * a))
    cam.rotation_euler = (AIM - cam.location).to_track_quat('-Z', 'Y').to_euler()
    key.location.x = 5 + 3 * a


sc.render.engine = 'CYCLES'
cy = sc.cycles
cy.samples, cy.use_adaptive_sampling, cy.adaptive_threshold = SAMPLES, True, .03
cy.use_denoising, cy.denoiser = True, 'OPENIMAGEDENOISE'
cy.max_bounces, cy.diffuse_bounces, cy.glossy_bounces = 6, 2, 5
cy.caustics_reflective = cy.caustics_refractive = False
cy.seed = 7
sc.render.use_persistent_data = True
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, SCALE
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - High Contrast'
sc.view_settings.exposure = .3
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'BW'
os.makedirs(OUT, exist_ok=True)
for f in todo:
    file = os.path.join(OUT, f'{f:04d}.png')
    if os.path.exists(file):
        continue
    pose(f)
    sc.render.filepath = file
    bpy.ops.render.render(write_still=True)

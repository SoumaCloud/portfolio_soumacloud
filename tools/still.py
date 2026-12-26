# The project pictures and their loops: one still life each, modelled and rendered in Blender (no stock, no AI).
#   blender -b --factory-startup -P tools/still.py -- <name,name|all> [samples] [width] [frames] [only,these,frames]
# Without frames: public/work/art-<name>.webp and -s.webp. With frames: public/work/art-<name>.mp4, a loop that starts and ends on the picture.
# Below 960 wide it is a test and stays in shots/.
import bpy, bmesh, math, os, shutil, subprocess, sys, time
import numpy as np
from math import pi, sin, cos
from mathutils import Matrix, Vector

arg = sys.argv[sys.argv.index('--') + 1:] + [''] * 5
names, N, W, F = arg[0], int(arg[1] or 64), int(arg[2] or 480), int(arg[3] or 0)
only = [int(i) for i in arg[4].split(',') if i]
H, root = W * 5 // 8, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
S = bpy.context.scene
Y = lambda x, y, z: Vector((x, -z, y))                                   # these scenes are drawn with y up
TAU = 2 * pi
ease = lambda x: (lambda k: k * k * (3 - 2 * k))(min(max(x, 0), 1))
bump = lambda t, a, b, c, d: ease((t - a) / (b - a)) - ease((t - c) / (d - c))      # 0, up between a and b, down between c and d

# ---- The studio: every picture has the same room, lens, eclipse and lights ----
def studio():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for group in (bpy.data.meshes, bpy.data.materials, bpy.data.curves):
        for d in list(group): group.remove(d)
    cd = bpy.data.cameras.new('lens'); cam = bpy.data.objects.new('lens', cd); S.collection.objects.link(cam); S.camera = cam
    cam.location = Y(-1.55, 1.62, 9.6); look = Y(0, 1.2, 0) - cam.location; cam.rotation_euler = look.to_track_quat('-Z', 'Y').to_euler()
    cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 24; cd.lens = 2.35 * 24
    cd.dof.use_dof = True; cd.dof.focus_distance = look.length; cd.dof.aperture_fstop = 1.0
    world()
    m = bpy.data.meshes.new('floor'); m.from_pydata([(-60, -60, 0), (60, -60, 0), (60, 60, 0), (-60, 60, 0)], [], [(0, 1, 2, 3)]); m.materials.append(principled('floor', Base_Color=(.0004, .0004, .0007, 1), Roughness=.13, IOR=1.6)); S.collection.objects.link(bpy.data.objects.new('floor', m))
    # The eclipse again, brighter, for the objects only: it draws the warm line round them. The floor must not see it.
    seen = bpy.data.collections.new('objects'); S.collection.children.link(seen)
    bm = bmesh.new(); r = 40 * math.tan(.152); a = [bm.verts.new((r * cos(i * TAU / 96), r * sin(i * TAU / 96), 0)) for i in range(96)]; b = [bm.verts.new(((r + .16) * cos(i * TAU / 96), (r + .16) * sin(i * TAU / 96), 0)) for i in range(96)]
    for i in range(96): bm.faces.new((a[i], a[i - 1], b[i - 1], b[i]))
    me = bpy.data.meshes.new('halo'); bm.to_mesh(me); bm.free(); me.materials.append(emission('halo', (1, .42, .11), 34, clear=True)); o = bpy.data.objects.new('halo', me); S.collection.objects.link(o)
    o.location = cam.location + SUN * 40; o.rotation_euler = SUN.to_track_quat('Z', 'Y').to_euler(); o.visible_camera = o.visible_transmission = o.visible_shadow = False
    o.light_linking.receiver_collection = seen
    return seen

fw = Vector((1.55, -.42, -9.6)).normalized(); h = math.hypot(fw.x, fw.z)
sun = Vector((fw.x - fw.z / h * .055, fw.y + .040, fw.z + fw.x / h * .055)).normalized(); SUN = Y(*sun)      # a little up and to the right of the middle

class E:                                                                 # shader maths written as plain sums
    def __init__(s, k): s.k = k
    __add__ = __radd__ = lambda a, b: f('ADD', a, b)
    __mul__ = __rmul__ = lambda a, b: f('MULTIPLY', a, b)
    __sub__ = lambda a, b: f('SUBTRACT', a, b)
    __rsub__ = lambda a, b: f('SUBTRACT', b, a)
def f(op, *a, clamp=False):
    q = S.world.node_tree.nodes.new('ShaderNodeMath'); q.operation = op; q.use_clamp = clamp
    for i, x in enumerate(a):
        if isinstance(x, E): S.world.node_tree.links.new(x.k, q.inputs[i])
        else: q.inputs[i].default_value = x
    return E(q.outputs[0])
def world():
    w = S.world = bpy.data.worlds.new('studio'); w.use_nodes = True; T = w.node_tree; n, L = T.nodes, T.links; n.clear()
    nz = n.new('ShaderNodeVectorMath'); nz.operation = 'NORMALIZE'; L.new(n.new('ShaderNodeTexCoord').outputs['Generated'], nz.inputs[0]); sp = n.new('ShaderNodeSeparateXYZ'); L.new(nz.outputs[0], sp.inputs[0])
    d = [E(sp.outputs[0]), E(sp.outputs[2]), E(sp.outputs[1]) * -1]; lp = n.new('ShaderNodeLightPath').outputs; off = (1 - E(lp['Is Camera Ray'])) * (1 - f('MINIMUM', E(lp['Transmission Depth']), 1.) * .994)      # the lights hardly show through glass, or a turning cube would flash white
    dot = lambda v: d[0] * v[0] + d[1] * v[1] + d[2] * v[2]
    r = sun.cross(Vector((0, 1, 0))).normalized(); u = r.cross(sun); x, y = dot(r), dot(u)
    a = f('ARCSINE', f('MINIMUM', f('SQRT', x * x + y * y), 1.)); a = a + f('LESS_THAN', dot(sun), 0.) * 9      # exact near the sun, where an arc cosine is not
    bright = .07 + .93 * f('POWER', f('MAXIMUM', .5 + .5 * f('DIVIDE', x * cos(1.75) + y * sin(1.75), f('MAXIMUM', f('SQRT', x * x + y * y), 1e-5)), 0.), 2.6)
    out, past = f('MAXIMUM', a - .152, 0.), f('GREATER_THAN', a, .152); e = lambda v, k: f('EXPONENT', v * (-1 / k))
    line, near, far = e(f('ABSOLUTE', a - .152), .0016) * 3 * bright, e(out, .010) * past * .55 * bright, e(out, .045) * past * .055 * bright
    def box(soft, v): k = f('DIVIDE', v, soft, clamp=True); return 1 - k * k * (3 - 2 * k)
    side = lambda v, c, w: f('ABSOLUTE', v - c) - w
    top = box(.10, side(d[0], -.05, .42)) * box(.10, side(d[2], .10, .22)) * f('GREATER_THAN', d[1], .3) * 8 * off
    left = box(.05, side(d[2], .05, .20)) * box(.05, side(d[1], .40, .42)) * f('LESS_THAN', d[0], 0.) * 8 * off
    right = box(.03, side(d[2], -.12, .07)) * box(.05, side(d[1], .42, .40)) * f('GREATER_THAN', d[0], 0.) * 13 * off
    up = f('DIVIDE', d[1] + .1, .6, clamp=True); c = n.new('ShaderNodeCombineColor')
    for i in range(3):
        lo, hi = (.0012, .0012, .0022)[i], (.0025, .0026, .005)[i]
        L.new((lo + (hi - lo) * up + line * (1., .44, .12)[i] + near * (1., .30, .05)[i] + far * (.42, .30, .55)[i] + top * (.95, .92, 1.)[i] + left * (.60, .54, 1.)[i] + right * (1., .62, .32)[i]).k, c.inputs[i])
    bg = n.new('ShaderNodeBackground'); L.new(c.outputs[0], bg.inputs[0]); o = n.new('ShaderNodeOutputWorld'); L.new(bg.outputs[0], o.inputs[0]); w.cycles.sampling_method = 'NONE'

# ---- Materials: black glass, clear glass, titanium, and one part that carries the amber light ----
def principled(name, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m
def emission(name, col, power, eye=None, clear=False):                                # eye: how bright it looks itself, next to how much it lights
    m = bpy.data.materials.new(name); m.use_nodes = True; n, L = m.node_tree.nodes, m.node_tree.links; n.clear(); e = n.new('ShaderNodeEmission'); L.new(e.outputs[0], n.new('ShaderNodeOutputMaterial').inputs[0]); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = power
    if clear: a = n.new('ShaderNodeAddShader'); L.new(e.outputs[0], a.inputs[0]); L.new(n.new('ShaderNodeBsdfTransparent').outputs[0], a.inputs[1]); L.new(a.outputs[0], next(x for x in n if x.type == 'OUTPUT_MATERIAL').inputs[0])       # what must not see it looks through it
    if eye:
        r = n.new('ShaderNodeMapRange'); r.inputs[3].default_value = power; r.inputs[4].default_value = eye; p = n.new('ShaderNodeLightPath'); L.new(f_max(n, L, p.outputs['Is Camera Ray'], p.outputs['Is Transmission Ray']), r.inputs[0]); L.new(r.outputs[0], e.inputs[1])
        w = n.new('ShaderNodeLayerWeight'); x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.inputs[6].default_value = (*col, 1); x.inputs[7].default_value = (1, .13, .012, 1); L.new(w.outputs['Facing'], x.inputs[0]); L.new(x.outputs[2], e.inputs[0])
    return m
def f_max(n, L, a, b): q = n.new('ShaderNodeMath'); q.operation = 'MAXIMUM'; L.new(a, q.inputs[0]); L.new(b, q.inputs[1]); return q.outputs[0]
def materials():
    global GLASS, TITAN, DARK, AMBER, GLOW, LINE
    GLASS = principled('clear glass', Base_Color=(.96, .96, .98, 1), Roughness=0., IOR=1.47, Specular_IOR_Level=.13, Transmission_Weight=1.)
    AMBER = principled('amber glass', Base_Color=(.86, .16, .012, 1), Roughness=.02, IOR=1.5, Transmission_Weight=1., Emission_Color=(1., .17, .01, 1), Emission_Strength=.022)
    TITAN = principled('titanium', Base_Color=(.60, .58, .62, 1), Metallic=1., Roughness=.24)
    DARK = principled('black glass', Base_Color=(.004, .004, .006, 1), Roughness=.12, IOR=1.89)
    GLOW = emission('light', (1, .26, .04), 9., 1.25); LINE = emission('limit', (1, .36, .08), 5., 1.35)

# ---- Shapes ----
def add(name, bm, m, smooth=True):
    me = bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free(); me.materials.append(m); o = bpy.data.objects.new(name, me); room.objects.link(o)
    if smooth: me.shade_smooth()
    return o
def box(name, hx, hy, hz, r, m, at=(0, 0, 0)):                           # half sizes, with y up, and the radius of its edges
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2, matrix=Matrix.Diagonal((hx, hz, hy, 1))); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=5, affect='EDGES', profile=.5); o = add(name, bm, m); o.location = Y(*at)
    k = o.modifiers.new('flat', 'WEIGHTED_NORMAL'); k.keep_sharp = True; return o
def ball(name, r, m, at): bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=160, v_segments=80, radius=r); o = add(name, bm, m); o.location = Y(*at); return o
def rod(name, r, m): bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=32, radius1=r, radius2=r, depth=1); return add(name, bm, m)
def span(o, a, b): a, b = Y(*a), Y(*b); o.location = (a + b) / 2; o.scale = (1, 1, (b - a).length); o.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler()
def tube(name, pts, r, m, closed=True):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 12; c.use_fill_caps = True; c.materials.append(m); s = c.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = closed; s.use_smooth = True
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    o = bpy.data.objects.new(name, c); room.objects.link(o); return o
def cut(o, *tools):
    for t in tools: k = o.modifiers.new('cut', 'BOOLEAN'); k.operation = 'DIFFERENCE'; k.solver = 'EXACT'; k.object = t; t.hide_render = t.hide_viewport = True
    o.modifiers.remove(o.modifiers['flat']); o.modifiers.new('edges', 'EDGE_SPLIT').split_angle = .45; o.modifiers.new('flat', 'WEIGHTED_NORMAL').keep_sharp = True; return o       # shade it only after the cut
def turn(o, *rs):                                                        # rotations about the drawing's own axes, in order
    m = Matrix(); ax = {'x': (1, 0, 0), 'y': (0, 0, 1), 'z': (0, -1, 0)}
    for a, k in rs: m = Matrix.Rotation(a, 4, ax[k]) @ m
    o.rotation_euler = m.to_euler()

# ---- The seven. Each returns a function that puts everything in its place at t, which runs 0..1 over the loop ----
def baid():                                                              # two agents take turns to reach for one memory
    y = 1.14     # the case sways only where its faces stay dark: turned further, they mirror the side lights and go white
    case = box('memory', .80, .80, .80, .055, GLASS, (0, y, 0)); rec = box('record', .27, .27, .27, .03, GLOW, (0, y, 0))
    a, b, ra, rb = ball('agent a', .44, DARK, (0, 0, 0)), ball('agent b', .44, TITAN, (0, 0, 0)), rod('reach a', .02, TITAN), rod('reach b', .02, TITAN)
    def at(t):
        turn(case, (.30 - .85 * (.5 - .5 * cos(TAU * t)), 'y')); turn(rec, (t * pi / 2, 'y'), (.62, 'x'), (.62, 'z'), (.30, 'y'))
        for o, r, s, z, go in ((a, ra, -1, .45, bump(t, .06, .24, .30, .48)), (b, rb, 1, -.35, bump(t, .54, .72, .78, .96))):
            o.location = Y(s * (2.12 - .30 * go), y, z * (1 - .1 * go)); span(r, (s * (1.72 - .30 * go), y, z * .85), (s * 1.17 - s * .02 * go, y, z * .55))
    return at
def avents():                                                            # load climbs; what has not happened yet is amber, and the alarm is lit before the limit
    bars = [box(f'bar {j}', .125 if j > 9 else .115, 1, .50, .018, AMBER if j > 9 else DARK) for j in range(14)]; alarm = box('alarm', .105, .105, .105, .02, GLOW); span(rod('limit', .010, LINE), (-3.1, 2.02, -.62), (3.1, 2.02, -.62))
    runner = box('load', .16, .013, .013, .008, emission('spark', (1, .46, .13), 16., 3.2))
    def at(t):
        w = TAU * t
        for j, o in enumerate(bars):
            p = j / 13; h = .16 + 1.12 * p ** 2.3 + .05 * sin(j * 2.4 + w) + .16 * p * p * sin(w)
            for v, z in zip(o.data.vertices, tops[j]): v.co.z = z + (h - 1 if z > 0 else 1 - h)       # taller, but with the same edges
            o.data.update(); o.location = Y(-2.60 + .40 * j, h + .012, 0)
        alarm.location = Y(1.0, 2 * (.16 + 1.12 * (9 / 13) ** 2.3 + .05 * sin(9 * 2.4 + w) + .16 * (9 / 13) ** 2 * sin(w)) + .20 + .035 * sin(2 * w), 0); turn(alarm, (t * pi / 2, 'y')); runner.location = Y(-5 + 10 * t, 2.02, -.62)
    tops = [[v.co.z for v in o.data.vertices] for o in bars]
    return at
def redshot():                                                           # the test gets locked
    hold = bpy.data.objects.new('lock', None); room.objects.link(hold)
    body = box('body', .88, .72, .30, .09, DARK); hole = [rod('hole', .135, DARK), box('slot', .05, .24, 1, .01, DARK, (0, -.16, 0))]; turn(hole[0], (pi / 2, 'x')); hole[0].location = Y(0, .10, 0); hole[0].scale = (1, 1, 2)
    room_in = box('room for the light', .31, .53, .11, .02, DARK, (0, -.05, 0)); cut(body, *hole, room_in); light = box('light inside', .30, .52, .10, .02, GLOW, (0, -.05, 0))
    seams = [box(f'seam {i}', .79, .006, .303, .004, TITAN, (0, v, 0)) for i, v in enumerate((-.53, .53))]; collars = [rod(f'collar {i}', .165, TITAN) for i in (0, 1)]
    for c, x in zip(collars, (-.52, .52)): c.location = Y(x, .725, 0); c.scale = (1, 1, .05)
    arch = [(-.52, 0, -.62)] + [(-.52 * cos(a), 0, .56 + .52 * sin(a)) for a in np.linspace(0, pi, 49)] + [(.52, 0, -.16)]; shackle = tube('shackle', arch, .105, TITAN, False)
    for o in (body, light, shackle, room_in, *hole, *seams, *collars): o.parent = hold
    def at(t):
        lift = bump(t, .10, .34, .52, .60); hold.location = Y(0, .755 - .03 * bump(t, .58, .61, .61, .70), 0); turn(hold, (-.42 + .52 * (.5 - .5 * cos(TAU * t)), 'y'))
        shackle.location = Y(0, .72 + .36 * lift, 0); shackle.rotation_euler = (0, 0, -.9 * bump(t, .20, .38, .42, .54)); shackle.location.x += -.52 + .52 * cos(shackle.rotation_euler.z); shackle.location.y += .52 * sin(shackle.rotation_euler.z)
    return at
def clobber():                                                           # every fact is linked to the one before it, so the bad link shows
    c = [(x, 0, z) for x, z in [(.32 + .37 * cos(a), .37 * sin(a)) for a in np.linspace(-pi / 2, pi / 2, 40)] + [(-.32 + .37 * cos(a), .37 * sin(a)) for a in np.linspace(pi / 2, 3 * pi / 2, 40)]]
    links = [tube(f'link {j}', c, .105, [TITAN, GLASS, DARK, AMBER, TITAN][j]) for j in range(5)]; core = tube('light', c, .026, GLOW); base = Matrix.Translation(Y(0, 1.22, 0)) @ Matrix.Rotation(.14, 4, (0, -1, 0)) @ Matrix.Rotation(-.30, 4, (0, 0, 1))
    def at(t):
        for j, o in [*enumerate(links), (3, core)]: o.matrix_world = base @ Matrix.Translation(((j - 2) * 1.02, 0, 0)) @ Matrix.Rotation((pi / 2 if j % 2 else 0) + .42 + pi * t + .10 * sin(TAU * t - j * .7) + .10 * sin(j * .7), 4, 'X')
    return at
def hunkledger():                                                        # a stack of changes, and the one nobody asked for slides out
    s = [box(f'change {j}', 1.30, .056, .86, .02, AMBER if j == 4 else GLASS if j % 3 == 2 else DARK) for j in range(8)]
    def at(t):
        for j, o in enumerate(s):
            odd = j == 4; o.location = Y(-.12 + (.92 - .62 * bump(t, .10, .40, .52, .92) if odd else 0), .14 + j * .235, 0); turn(o, (.52 - .16 * bump(t, .10, .40, .52, .92) if odd else .34 + .035 * sin(j * 2.3 + TAU * t), 'y'))
    return at
def ayuvox():                                                            # medicine and voice: a capsule, and the sound it makes on still water
    lo, hi, r = -.66, .66, .46; arc = lambda a, b, c: [(r * cos(k), c + r * sin(k)) for k in np.linspace(a, b, 40)]
    def shell(name, prof, m):
        bm = bmesh.new(); vs = [bm.verts.new((x, 0, z)) for x, z in prof]; es = [bm.edges.new(p) for p in zip(vs, vs[1:])]; bmesh.ops.spin(bm, geom=vs + es, axis=(0, 0, 1), cent=(0, 0, 0), angle=TAU, steps=160); bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4); o = add(name, bm, m); k = o.modifiers.new('edge', 'EDGE_SPLIT'); k.split_angle = .7; return o
    glass = shell('glass half', [(0, .012)] + [(r, .012)] + arc(0, pi / 2, hi)[:-1] + [(0, hi + r)], GLASS); metal = shell('metal half', [(0, lo - r)] + arc(-pi / 2, 0, lo)[1:] + [(r, -.012), (0, -.012)], TITAN); core = shell('voice', [(0, .195)] + [(.085 * cos(k), .28 + .085 * sin(k)) for k in np.linspace(-pi / 2, 0, 16)][1:] + [(.085 * cos(k), .64 + .085 * sin(k)) for k in np.linspace(0, pi / 2, 16)][:-1] + [(0, .725)], GLOW)
    n = 620; g = np.linspace(-1, 1, n); gx, gz = np.meshgrid(.35 + np.sign(g) * np.abs(g) ** 1.7 * 22, .1 + np.sign(g) * np.abs(g) ** 1.7 * 22); R = np.hypot(gx - .35, gz - .1); env = np.exp(-R * .42) * np.clip(R / .5, 0, 1) ** 2 * (3 - 2 * np.clip(R / .5, 0, 1)) * .045
    i = np.arange((n - 1) * n).reshape(n - 1, n)[:, :-1].ravel(); quads = np.stack([i, i + n, i + n + 1, i + 1], 1); me = bpy.data.meshes.new('water'); me.from_pydata(np.stack([gx, -gz, 0 * gx], -1).reshape(-1, 3).tolist(), [], quads.tolist()); me.shade_smooth(); me.materials.append(principled('water', Base_Color=(.0004, .0004, .0007, 1), Roughness=.08, IOR=1.6)); S.collection.objects.link(bpy.data.objects.new('water', me)); bpy.data.objects['floor'].hide_render = True
    co = np.stack([gx, -gz, 0 * gx], -1).astype('f')
    def at(t):
        w = TAU * t; co[..., 2] = env * np.sin(R * 8.5 - w * 3); me.vertices.foreach_set('co', co.ravel()); me.update()
        for o in (glass, metal, core): o.location = Y(0, 1.36 + .05 * sin(w), 0); turn(o, (.18, 'x'), (-.56 - .07 * sin(w), 'z'))
        core.scale = (1, 1, 1 + .06 * sin(3 * w))
    return at
def akte():                                                              # the same page, written again for three readers
    pages, lines = [], []
    for j, n in enumerate((3, 6, 11)):
        o = box(f'page {j}', .68, 1.02, .045, .018, GLASS if j == 1 else DARK); h = 1.62 / n; pages.append(o)
        for r in range(n):
            w = .52 - .20 * (r == 0) - .07 * ((r * .618 * n) % 1); l = box(f'line {j} {r}', w, min(h * .16, .05), .012, .006, GLOW); l.parent = o; lines.append((l, w, -.81 + h * (r + .5), (n - 1 - r) / n))
            for v in l.data.vertices: v.co.x += w                        # it grows from the left
    def at(t):
        for j, o in enumerate(pages): o.location = Y((j - 1) * 1.62, 1.12, .42 - .42 * j); turn(o, (.46 - (.34 + .10 * j) * (.5 - .5 * cos(TAU * t)), 'y'))
        for l, w, y, k in lines: l.location = Y(-.52, y, .052); l.scale = (max(1 - bump(t, .10 + .14 * k, .22 + .14 * k, .40 + .38 * k, .52 + .38 * k), .001), 1, 1); l.hide_render = l.scale.x < .02
    return at

# ---- Render: light first, then the same film curve and bloom for every picture ----
def device():
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
    for d in p.devices: d.use = d.type == 'METAL'
    S.render.engine = 'CYCLES'; c = S.cycles; c.device = 'GPU'; c.samples = N; c.use_adaptive_sampling = True; c.adaptive_threshold = .012; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_use_gpu = True
    c.max_bounces = 14; c.glossy_bounces = 6; c.transmission_bounces = 14; c.diffuse_bounces = 1; c.sample_clamp_indirect = 6; c.blur_glossy = .3
    S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = W, H, 100; S.render.use_persistent_data = True
    S.render.image_settings.file_format = 'OPEN_EXR'; S.render.image_settings.color_depth = '16'; S.render.image_settings.color_mode = 'RGB'
yy, xx = np.mgrid[0:H, 0:W]; VIG = 1 - (((xx + .5) / W - .5) ** 2 + ((yy + .5) / H - .5) ** 2)[..., None] * .5
def shoot(path):
    raw = os.path.join(root, f'shots/raw-{os.getpid()}.exr'); S.render.filepath = raw; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(raw); im.colorspace_settings.name = 'Non-Color'; px = np.empty(W * H * 4, 'f'); im.pixels.foreach_get(px); bpy.data.images.remove(im); px = px.reshape(H, W, 4)
    c = np.maximum(px[..., :3], 0) * 1.25 * VIG; px[..., :3] = np.clip(c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14), 0, 1) ** (1 / 2.2); px[..., 3] = 1
    out = bpy.data.images.new('out', W, H); out.pixels.foreach_set(px.ravel()); out.filepath_raw = path; out.file_format = 'PNG'; out.save(); bpy.data.images.remove(out)
BLOOM = lambda name: f"format=gbrp,split=3[a][b][c];[b]curves=all='0/0 0.45/0 1/1',gblur=sigma={W * .00875}[x];[c]curves=all='0/0 0.45/0 1/1',gblur=sigma={W * .04375}[y];[x][y]blend=all_mode=screen[z];[a][z]blend=all_mode=screen:all_opacity=0.42,lut3d=file=shots/grade-{name}.cube:interp=tetrahedral"
run = lambda *a: subprocess.run([str(x) for x in a], check=True)
ALL = dict(baid=baid, avents=avents, redshot=redshot, clobber=clobber, hunkledger=hunkledger, ayuvox=ayuvox, akte=akte)
os.chdir(root); os.makedirs('shots', exist_ok=True); PATH = '/opt/homebrew/bin/'
__import__('runpy').run_path('tools/grade.py', run_name='__main__')      # the light of each picture in the colour of its project
for name in ALL if names == 'all' else names.split(',') if names else ():
    t0 = time.time(); room = studio(); materials(); at = ALL[name](); device()
    if F:
        d = f'shots/loop-{name}'; shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
        for i in only or range(F): at(i / F); shoot(f'{d}/{i:03d}.png')
        if not only: run(PATH + 'ffmpeg', '-v', 'error', '-y', '-framerate', 24, '-i', f'{d}/%03d.png', '-filter_complex', BLOOM(name) + ',scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slower', '-tune', 'film', '-crf', 21, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', '-an', f"{'public/work/art-' if W >= 960 else 'shots/loop-'}{name}.mp4")
    else:
        at(0); shoot(f'shots/r-{name}.png'); run(PATH + 'ffmpeg', '-v', 'error', '-y', '-i', f'shots/r-{name}.png', '-filter_complex', BLOOM(name), f'shots/n-{name}.png')
        if W >= 1600:
            for w, q, s in ((1600, 86, ''), (640, 82, '-s')): run(PATH + 'cwebp', '-quiet', '-q', q, '-resize', w, 0, f'shots/n-{name}.png', '-o', f'public/work/art-{name}{s}.webp')
    if os.path.exists(f'shots/raw-{os.getpid()}.exr'): os.remove(f'shots/raw-{os.getpid()}.exr')
    print('DONE', name, round(time.time() - t0, 1), 's', flush=True)

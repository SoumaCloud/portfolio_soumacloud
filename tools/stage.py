# The stage around the pictures, modelled and rendered in Blender in the same studio (tools/still.py): the sea, the clouds, the sun, the glass tabs of the inner ring, the planets.
#   blender -b --factory-startup -P tools/stage.py -- <sea|sky|sun|tabs|planets> [samples] [scale] [only,these,frames or planets]
# scale 1 is the size the site uses; anything less is a test. Frames go to shots/<name>/, tools/stage.sh packs them for the site.
# The sea and the clouds are light, not colour: red and green hold what the sun gives, blue what the night sky gives. The site tints them (src/sky.js).
import json, os, sys
mine = sys.argv[sys.argv.index('--') + 1:] + [''] * 4
what, scale, sys.argv = mine[0], float(mine[2] or 1), [sys.argv[0], '--', '', mine[1] or '48']
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'still.py')).read())
only = [int(i) for i in mine[3].split(',') if i.isdigit()]

def clean(w, h, lens, up=0.):                                            # an empty scene and a level camera that looks along +y. lens in pixels, up moves the horizon
    global room
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for group in (bpy.data.meshes, bpy.data.materials, bpy.data.curves, bpy.data.lights):
        for d in list(group): group.remove(d)
    room = S.collection; cd = bpy.data.cameras.new('lens'); cam = bpy.data.objects.new('lens', cd); room.objects.link(cam); S.camera = cam
    cam.rotation_euler = (pi / 2, 0, 0); cd.sensor_width = 36; cd.lens = lens / w * 36; cd.shift_y = up / w; cd.clip_end = 1e5
    device(); S.render.resolution_x, S.render.resolution_y = round(w * scale), round(h * scale); return cam
def light():                                                             # the frame as numbers, top row first
    raw = os.path.join(root, f'shots/raw-{os.getpid()}.exr'); S.render.filepath = raw; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(raw); im.colorspace_settings.name = 'Non-Color'; w, h = im.size; px = np.empty(w * h * 4, 'f'); im.pixels.foreach_get(px); bpy.data.images.remove(im); os.remove(raw)
    return px.reshape(h, w, 4)[::-1]
def save(px, path):
    h, w = px.shape[:2]
    if px.shape[2] == 3: px = np.dstack([px, np.ones((h, w))])
    out = bpy.data.images.new('out', w, h, alpha=True); out.colorspace_settings.name = 'Non-Color'; out.alpha_mode = 'CHANNEL_PACKED'; out.pixels.foreach_set(np.clip(px[::-1], 0, 1).astype('f').ravel()); out.filepath_raw = path; out.file_format = 'PNG'; out.save(); bpy.data.images.remove(out)
def folder(name): d = f'shots/{name}'; os.makedirs(d, exist_ok=True); return d
def sums(name):                                                          # a world made of plain sums: gives the direction x, y (up), z (ahead)
    w = S.world = bpy.data.worlds.new(name); w.use_nodes = True; n, L = w.node_tree.nodes, w.node_tree.links; n.clear()
    nz = n.new('ShaderNodeVectorMath'); nz.operation = 'NORMALIZE'; L.new(n.new('ShaderNodeTexCoord').outputs['Generated'], nz.inputs[0]); sp = n.new('ShaderNodeSeparateXYZ'); L.new(nz.outputs[0], sp.inputs[0])
    def show(*rgb):
        c = n.new('ShaderNodeCombineColor')
        for i, v in enumerate(rgb): L.new(v.k, c.inputs[i])
        bg = n.new('ShaderNodeBackground'); L.new(c.outputs[0], bg.inputs[0]); L.new(bg.outputs[0], n.new('ShaderNodeOutputWorld').inputs[0]); w.cycles.sampling_method = 'NONE'
    return E(sp.outputs[0]), E(sp.outputs[2]), E(sp.outputs[1]), show
gamma = lambda x: np.clip(x, 0, 1) ** (1 / 2.2)
film = lambda x: np.clip(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0, 1)
LENS = 1236.                                                             # a screen 900 high seen at 40 degrees: sea, clouds and sun share this eye

# ---- The sea: swell that repeats exactly after eight seconds, because every wave in it does ----
T, FPS = 8, 24
def sea():
    w, h, eye = 1600, 304, 2.3; cam = clean(w, h, LENS, -h / 2); cam.location = (0, 0, eye); rng = np.random.default_rng(7)
    py = np.linspace(.7, h * 1.16, 520); px = np.linspace(-50, w + 50, 1080); far = (eye * LENS / py)[:, None]; X = ((px[None] - w / 2) / LENS * far).astype('f'); Yy = np.broadcast_to(far, X.shape).astype('f')
    gap = np.maximum(np.gradient(far[:, 0])[:, None] * -1, 1.6 / LENS * far); waves, lost = [], np.zeros_like(far)
    for n in range(3, 34):
        om = TAU * n / T; k = om * om / 9.81; C = np.zeros(X.shape, 'c8'); part = .092 ** 2 * np.exp(-((np.log(n / 11.)) / .72) ** 2) / 14.3; keep = np.clip((TAU / k) / (gap * 2.4) - .6, 0, 1)
        for _ in range(7):
            a = -pi / 2 + rng.normal(0, .62); C += np.exp(1j * (k * (cos(a) * X + sin(a) * Yy) + rng.uniform(0, TAU))).astype('c8')
        waves.append((om, C * (keep * math.sqrt(2 * part / 7) / k).astype('f'))); lost += part * (1 - keep ** 2)
    m, c = X.shape; i = np.arange((m - 1) * c).reshape(m - 1, c)[:, :-1].ravel(); me = bpy.data.meshes.new('sea'); me.vertices.add(m * c); me.loops.add(len(i) * 4); me.polygons.add(len(i))
    me.loops.foreach_set('vertex_index', np.stack([i, i + 1, i + c + 1, i + c], 1).ravel()); me.polygons.foreach_set('loop_start', np.arange(len(i)) * 4); co = np.stack([X, Yy, 0 * X], -1).astype('f'); me.vertices.foreach_set('co', co.ravel()); me.update(calc_edges=True); me.shade_smooth()
    r = me.attributes.new('rough', 'FLOAT', 'POINT'); r.data.foreach_set('value', np.broadcast_to(np.clip((2 * lost) ** .25, .07, .5), X.shape).astype('f').ravel())
    mat = principled('water', Base_Color=(0, 0, 0, 1), IOR=1.34); q = mat.node_tree.nodes.new('ShaderNodeAttribute'); q.attribute_name = 'rough'; mat.node_tree.links.new(q.outputs['Fac'], next(x for x in mat.node_tree.nodes if x.type == 'BSDF_PRINCIPLED').inputs['Roughness']); me.materials.append(mat); room.objects.link(bpy.data.objects.new('sea', me))
    # What the water sees: the sun with its glow, and a night sky that is a little lighter high up
    x, y, z, show = sums('night over water'); el = math.atan(.35 * 900 / LENS); cy = y * cos(el) - z * sin(el); a = f('ARCSINE', f('MINIMUM', f('SQRT', x * x + cy * cy), 1.)) + f('LESS_THAN', z, 0.) * 9
    disc = f('DIVIDE', .150 - a, .01, clamp=True); glow = f('EXPONENT', f('MAXIMUM', a - .15, 0.) * -9.) * .30; high = f('DIVIDE', y - .10, .55, clamp=True)
    s = disc * 1.6 + glow; show(s, s, high * high * .55 + f('EXPONENT', f('ABSOLUTE', y) * -14.) * .05)
    S.cycles.max_bounces = 3; S.cycles.glossy_bounces = 2; S.cycles.sample_clamp_indirect = 3; d = folder('sea')
    for t in only or range(T * FPS):
        co[..., 2] = sum((C * np.exp(-1j * om * t / FPS)).real for om, C in waves); me.vertices.foreach_set('co', co.ravel()); me.update()
        p = light()[..., :3]; save(np.dstack([gamma(film(p[..., 0] * 1.1))] * 2 + [gamma(film(p[..., 2] * 1.1))]), f'{d}/{t:03d}.png'); print('frame', t, flush=True)

# ---- The clouds: thin veils lit from behind, one still picture that meets itself at the sides, so the site can let it drift for ever ----
def sky():
    w, h, wrap = 2560, 800, 320; cam = clean(w + wrap, h, 1000); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 1800
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = (2000, 160, 620); o.location = (0, 500, 0); m = bpy.data.materials.new('cloud'); m.use_nodes = True; o.data.materials.append(m); n, L = m.node_tree.nodes, m.node_tree.links; n.clear()
    def mth(op, a, b, clamp=False):
        q = n.new('ShaderNodeMath'); q.operation = op; q.use_clamp = clamp
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)): q.inputs[i].default_value = v
            else: L.new(v, q.inputs[i])
        return q.outputs[0]
    geo = n.new('ShaderNodeNewGeometry')
    def noise(size, detail, rough, twist):
        mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = [1 / v for v in size]; mp.inputs['Rotation'].default_value = (0, .10, 0); L.new(geo.outputs['Position'], mp.inputs[0])
        q = n.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = 1; q.inputs['Detail'].default_value = detail; q.inputs['Roughness'].default_value = rough; q.inputs['Distortion'].default_value = twist; L.new(mp.outputs[0], q.inputs['Vector']); return q.outputs[0]
    # Long streaks, torn by finer ones, only where a slow third noise lets them be
    long_, fine, where = noise((420, 200, 58), 8, .60, .5), noise((120, 80, 15), 6, .62, .9), noise((640, 400, 210), 2, .4, 0)
    dens = mth('ADD', mth('MULTIPLY', long_, .68), mth('MULTIPLY', fine, .32)); dens = mth('ADD', dens, mth('MULTIPLY', mth('SUBTRACT', where, .5), .55)); dens = mth('MULTIPLY', mth('SUBTRACT', dens, .505), 3.1, True); dens = mth('MULTIPLY', mth('POWER', dens, 1.9), .030)
    v = n.new('ShaderNodeVolumeScatter'); v.inputs['Color'].default_value = (.93, .93, .93, 1); v.inputs['Anisotropy'].default_value = .5; L.new(dens, v.inputs['Density']); L.new(v.outputs[0], n.new('ShaderNodeOutputMaterial').inputs['Volume'])
    for col, power, rot, soft in (((1, 1, 0), 2.2, (pi / 2, 0, pi), .1), ((0, 0, 1), 5., (.6, .5, 0), .3)):
        l = bpy.data.lights.new('l', 'SUN'); l.color = col; l.energy = power; l.angle = soft; q = bpy.data.objects.new('l', l); room.objects.link(q); q.rotation_euler = rot
    x, y, z, show = sums('nothing'); show(x * 0, x * 0, x * 0); c = S.cycles; c.max_bounces = 4; c.volume_bounces = 3; c.sample_clamp_indirect = 2; c.adaptive_threshold = .03
    p = light()[..., :3]; k = round(wrap * scale); t = np.linspace(0, 1, k)[None, :, None]; t = t * t * (3 - 2 * t); p = np.concatenate([p[:, -k:] * (1 - t) + p[:, :k] * t, p[:, k:-k]], 1)      # the right end fades into the left one
    save(np.dstack([gamma(film(p[..., 0]))] * 2 + [gamma(film(p[..., 2]))]), 'shots/clouds.png')

# ---- The tabs of the inner ring: smoked glass with a light in it, seen from every side they turn to ----
def tabs():
    shapes = json.load(open('shots/shapes.json'))['tabs']; k = len(shapes); cell = 160; cam = clean(cell * k, cell, 1000); world(); cd = cam.data; cd.type = 'ORTHO'; cd.ortho_scale = 2.1 * k; cam.location = (0, -20, 0); materials()      # the tabs stand far behind one another, so none is mirrored in the next
    S.render.film_transparent = True; S.cycles.film_transparent_glass = True; S.render.image_settings.color_mode = 'RGBA'
    smoke = principled('smoked glass', Base_Color=(.60, .60, .68, 1), Roughness=.0, IOR=1.46, Specular_IOR_Level=.42, Transmission_Weight=1.); ivory = emission('ivory light', (1, .80, .58), 2.2, 1.5); tiles = []
    for j, s in enumerate(shapes):
        hold = bpy.data.objects.new('tab', None); room.objects.link(hold); hold.location = ((j - (k - 1) / 2) * 2.1, 30 * j, 0); parts = [box('tile', .80, .80, .15, .028, smoke)]; bw, bh = s['box']; size = .98
        to = lambda p: ((p[0] - bw / 2) * size, (.5 - p[1]) * size)
        if 'fill' in s:
            c = bpy.data.curves.new('icon', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = .035; pts = [p for q in s['fill'] for p in q]; mx, my = [(min(p[i] for p in pts) + max(p[i] for p in pts)) / 2 for i in (0, 1)]
            for q in s['fill']: sp = c.splines.new('POLY'); sp.points.add(len(q) - 1); sp.use_cyclic_u = True; [setattr(a, 'co', ((p[0] - mx) * size, (my - p[1]) * size, 0, 1)) for a, p in zip(sp.points, q)]
            o = bpy.data.objects.new('icon', c); room.objects.link(o); c.materials.append(ivory); o.rotation_euler = (pi / 2, 0, 0); o.location = (0, -.02, 0); parts.append(o)
        else:
            for l in s['lines']: pts = [to(p) for p in l['pts']]; parts.append(tube('icon', [(x, -.02, z) for x, z in (pts[:-1] if l['closed'] else pts)], .036, ivory, l['closed']))
        for o in parts: o.parent = hold
        tiles.append(hold)
    S.cycles.max_bounces = 10; d = folder('tabs'); n = 41
    for t in only or range(n):
        for o in tiles: o.rotation_euler = (.13, 0, (t / (n - 1) * 2 - 1) * .80)
        p = light(); a = p[..., 3:4]; c = film(np.maximum(p[..., :3], 0) * 1.15 / np.maximum(a, .02)); save(np.dstack([gamma(c), a]), f'{d}/{t:03d}.png'); print('frame', t, flush=True)

# ---- The surface of the sun, laid out like a map of the world, so the site can turn it: slow cells, and darker threads between them ----
def sun_():
    cam = clean(2048, 1024, 1000); cam.data.type = 'PANO'; cam.data.panorama_type = 'EQUIRECTANGULAR'; bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=128, ring_count=64); o = bpy.context.object; m = bpy.data.materials.new('sun'); m.use_nodes = True; o.data.materials.append(m); n, L = m.node_tree.nodes, m.node_tree.links; n.clear()
    geo = n.new('ShaderNodeNewGeometry').outputs['Position']
    def noise(scale, detail, twist, w=0.): q = n.new('ShaderNodeTexNoise'); q.noise_dimensions = '4D'; q.inputs['Scale'].default_value = scale; q.inputs['Detail'].default_value = detail; q.inputs['Distortion'].default_value = twist; q.inputs['W'].default_value = w; L.new(geo, q.inputs['Vector']); return q.outputs[0]
    def mth(op, a, b, clamp=False):
        q = n.new('ShaderNodeMath'); q.operation = op; q.use_clamp = clamp
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)): q.inputs[i].default_value = v
            else: L.new(v, q.inputs[i])
        return q.outputs[0]
    big, mid, fine = noise(2.1, 5, 1.6), noise(6.5, 6, 2.2, 4.), noise(26, 4, .8, 9.)
    thread = mth('SUBTRACT', 1., mth('MULTIPLY', mth('ABSOLUTE', mth('SUBTRACT', mid, .5), 0), 9., True))
    v = mth('ADD', mth('MULTIPLY', mth('SUBTRACT', big, .5), 1.5), mth('MULTIPLY', mth('SUBTRACT', fine, .5), .55)); v = mth('SUBTRACT', mth('ADD', v, .62), mth('MULTIPLY', thread, .26)); e = n.new('ShaderNodeEmission'); L.new(v, e.inputs['Strength']); L.new(e.outputs[0], n.new('ShaderNodeOutputMaterial').inputs[0])
    x, y, z, show = sums('nothing'); show(x * 0, x * 0, x * 0); save(np.clip(light()[..., :3], 0, 1), 'shots/sun.png')

# ---- The planets, one for each project, in the colours of a sky at dusk: amber, coral, crimson, rose, plum, lavender, indigo. Their surfaces are laid out like maps of the world, so the site can turn and light them. It takes only light and dark from them and gives each one colour (src/planet.js) ----
def planets():
    cam = clean(2048, 1024, 1000); cam.data.type = 'PANO'; cam.data.panorama_type = 'EQUIRECTANGULAR'
    node = lambda kind: S.world.node_tree.nodes.new(kind); link = lambda a, b: S.world.node_tree.links.new(a, b)
    def put(q, name, v): link(v.k, q.inputs[name]) if isinstance(v, E) else setattr(q.inputs[name], 'default_value', v)
    def point(p, k): q = node('ShaderNodeCombineXYZ'); [put(q, i, a * b) for i, (a, b) in enumerate(zip(p, k if isinstance(k, tuple) else (k, k, k)))]; return q.outputs[0]
    def noise(p, k, detail=8, rough=.55, twist=0., kind='FBM', seed=0.):                       # -1 to 1, mostly
        q = node('ShaderNodeTexNoise'); q.noise_dimensions = '4D'; q.noise_type = kind; q.normalize = kind == 'FBM'; link(point(p, k), q.inputs['Vector'])
        for i, v in (('W', seed), ('Scale', 1.), ('Detail', detail), ('Roughness', rough), ('Distortion', twist)): put(q, i, v)
        return (E(q.outputs[0]) - .5) * 2. if kind == 'FBM' else E(q.outputs[0])
    def cells(p, k, what='F1'): q = node('ShaderNodeTexVoronoi'); q.feature = what; q.inputs['Scale'].default_value = 1.; link(point(p, k), q.inputs['Vector']); return E(q.outputs['Distance']), (E(node_split(q.outputs['Color'])) if what == 'F1' else None)
    def node_split(c): q = node('ShaderNodeSeparateColor'); link(c, q.inputs[0]); return q.outputs[0]
    def soft(v, a, b): q = node('ShaderNodeMapRange'); q.interpolation_type = 'SMOOTHSTEP'; q.inputs[1].default_value, q.inputs[2].default_value = a, b; put(q, 0, v); return E(q.outputs[0])
    def ramp(v, *stops):                                                                       # stops: place, colour as the site writes it
        q = node('ShaderNodeValToRGB'); put(q, 0, v); r = q.color_ramp; r.interpolation = 'EASE'
        for i, (at, col) in enumerate(stops): e = r.elements[i] if i < 2 else r.elements.new(at); e.position = at; e.color = (*[int(col[j:j + 2], 16) / 255 for j in (0, 2, 4)], 1)
        c = node('ShaderNodeSeparateColor'); link(q.outputs[0], c.inputs[0]); return [E(c.outputs[i]) for i in range(3)]
    mix = lambda a, b, t: [x * (1. - t) + y * t for x, y in zip(a, b)]
    ink = lambda col: [int(col[j:j + 2], 16) / 255 for j in (0, 2, 4)]
    def bend(p, k, by, **o): return [a + noise(p, k, seed=3.1 * i + 1., **o) * by for i, a in enumerate(p)]      # a place pushed about by a noise
    def craters(p, k, many, seed=0.):                                                          # height of a field of craters: a floor, a raised rim, a skirt
        d, r = cells([a + seed for a in p], k); size = r * .26 + .12; d = f('DIVIDE', d, size); on = f('LESS_THAN', f('FRACT', r * 7.3), many)
        return (soft(d, .55, .98) * soft(d, 1.45, 1.0) * 1. - soft(d, .98, .5) * .62 + soft(d, 2.6, 1.1) * soft(d, .98, 1.1) * .18) * on
    def storm(p, lon, lat, a, b):                                                              # distance from the eye of a storm, and the two directions in it
        e = (-sin(lon), cos(lon), 0.); u = (-sin(lat) * cos(lon), -sin(lat) * sin(lon), cos(lat)); c = (cos(lat) * cos(lon), cos(lat) * sin(lon), sin(lat)); dot = lambda q: p[0] * q[0] + p[1] * q[1] + p[2] * q[2]
        x, y = dot(e) * (1 / a), dot(u) * (1 / b); return f('SQRT', x * x + y * y) + f('LESS_THAN', dot(c), 0.) * 9., x, y

    def avents(p):                                                                             # streams that run past each other, and one great storm
        d, sx, sy = storm(p, 1.0, -.34, .50, .25); push = f('EXPONENT', d * d * -1.1); x, y, z = p; curl = noise(p, (2.6, 2.6, 13.), 7, .6, .7); fine = noise(p, (5., 5., 46.), 6, .62, .9, seed=4.)
        lat = z + curl * .055 + noise(p, (1.2, 1.2, 3.), 3, seed=7.) * .05 + f('SIGN', sy) * push * .09; band = noise([lat * 5.2, x * .16, y * .16], 1., 4, .58, seed=2.4)
        v = band * .62 + fine * .13 + curl * .12 + .47 + soft(f('ABSOLUTE', z), .55, 1.) * -.16; belt = soft(noise([lat * 2.3, x * .1, y * .1], 1., 2, seed=21.), .0, .42); c = mix(ramp(v, (.10, '160906'), (.30, '54200f'), (.44, 'a04a1f'), (.56, 'd08343'), (.70, 'e8b680'), (.86, 'f3dfc2')), ramp(v, (.10, '120810'), (.30, '43202f'), (.46, '834054'), (.62, 'b97a80'), (.80, 'e0b7ab'), (.92, 'f2dfd0')), belt)
        turn = f('ARCTAN2', sy, sx) + d * 5.4; eye = noise([f('COSINE', turn) * d, f('SINE', turn) * d, z * .3], 2.3, 5, .6, .6, seed=9.); return mix(c, ramp(eye * .72 + .56 - d * .22, (.08, '2c0c07'), (.36, '8a3017'), (.58, 'c4683a'), (.86, 'ecc09a')), soft(d, 1.12, .82))
    def baid(p):                                                                               # a quiet giant: broad veils of lavender
        x, y, z = p; curl = noise(p, (1.7, 1.7, 7.), 6, .55, .5); lat = z + curl * .05; band = noise([lat * 4.1, x * .12, y * .12], 1., 3, .5, seed=5.2); fine = noise(p, (3.2, 3.2, 38.), 6, .6, .5, seed=1.); high = noise(p, (3., 3., 15.), 8, .62, 1.1, seed=6.)
        v = band * .56 + fine * .13 + curl * .10 + .50 + soft(f('ABSOLUTE', z), .55, 1.) * -.16; belt = soft(noise([lat * 1.9, x * .1, y * .1], 1., 2, seed=31.), .02, .40); c = mix(ramp(v, (.06, '0d0b18'), (.30, '37325a'), (.48, '6d679c'), (.64, 'a09ac9'), (.84, 'd3cee9')), ramp(v, (.06, '140b14'), (.30, '553050'), (.48, '94618a'), (.64, 'c696ab'), (.84, 'ecd0cb')), belt); return mix(c, ink('ece9f6'), soft(high, .16, .85) * .42)
    def redshot(p):                                                                            # rust, dark plains, a canyon, a cold cap
        q = bend(p, 1.6, .22, detail=5); big = noise(q, 1.15, 9, .58, .3, seed=2.); fine = noise(p, 7., 9, .66, .2, seed=5.); dust = noise(p, (3., 3., 7.), 6, .6, 1.2, seed=8.); pit = craters(p, 5.5, .45) * .8 + craters(p, 12., .5, 3.) * .5 + craters(p, 27., .5, 7.) * .28
        rift = soft(f('ABSOLUTE', noise(bend(p, 3.4, .05, detail=6), (.9, .9, 2.2), 2, .4, seed=11.)), .035, .0) * soft(noise(p, 1.1, 2, seed=13.), .02, .34); v = big * .55 + fine * .16 + dust * .10 + pit * .10 + .47 - rift * .30
        c = mix(ramp(v, (.12, '120504'), (.34, '43140d'), (.50, '933722'), (.64, 'c0613c'), (.80, 'd9986c'), (.94, 'eccaa8')), ramp(v, (.12, '0f0509'), (.34, '3a1020'), (.50, '772a35'), (.64, 'a8564f'), (.80, 'cf8f7a'), (.94, 'e9c6ae')), soft(noise(p, .9, 4, seed=15.), -.06, .40)); return mix(c, ramp(fine * .3 + pit * .15 + .7, (0., 'a78f8c'), (1., 'f2e8e4')), soft(p[2] + big * .05 + fine * .05 + dust * .02, .945, .985))
    def clobber(p):                                                                            # a black crust, and the fire that shows through it
        q = bend(p, 2.2, .20, detail=8, rough=.62); w = bend(p, 6., .07, detail=6, rough=.65); a, b, c3 = cells(q, 2.3, 'DISTANCE_TO_EDGE')[0], cells(w, 6.4, 'DISTANCE_TO_EDGE')[0], cells(w, 16., 'DISTANCE_TO_EDGE')[0]
        where = soft(noise(p, 1.25, 4, seed=3.), -.05, .55); rock = noise(p, 9., 10, .68, .3, seed=6.); plate = noise(q, 2.4, 6, seed=9.); crust = ramp(rock * .42 + plate * .20 + soft(b, 0., .16) * .20 + .30, (.05, '050407'), (.45, '14101a'), (.75, '2b2230'), (1., '54404c'))
        heat = f('MAXIMUM', soft(a, .060, .0) * (where * .72 + .26), soft(b, .060, .0) * where * .72); heat = f('MAXIMUM', heat, soft(c3, .08, .0) * where * where * .42) + soft(a, .26, .0) * where * .16; heat = heat * (rock * .40 + .92)
        return mix(crust, mix(ramp(heat, (.08, '1a0604'), (.34, '6b170c'), (.62, 'b8421d'), (.86, 'e07c43'), (1., 'eeb27e')), ramp(heat, (.08, '17040a'), (.34, '6a1026'), (.62, 'b02a44'), (.86, 'd9666a'), (1., 'efb0a0')), soft(noise(p, 1.1, 3, seed=17.), -.25, .35)), soft(heat, .06, .40))
    def hunkledger(p):                                                                         # an old moon that keeps a record of every hit
        q = bend(p, 1.3, .16, detail=5); sea_ = soft(noise(q, 1.0, 6, .55, seed=4.), -.02, .36); fine = noise(p, 11., 10, .68, seed=5.); pit = craters(p, 3.1, .42, 2.) + craters(p, 6.6, .55, 5.) * .8 + craters(p, 14., .6, 1.) * .55 + craters(p, 30., .6, 9.) * .34 + craters(p, 58., .6, 4.) * .2
        v = fine * .15 + pit * .17 + noise(p, 2.4, 6, seed=8.) * .10 + .60 - sea_ * .26; return mix(ramp(v, (.10, '0f0d17'), (.32, '383450'), (.52, '736e94'), (.70, 'a6a1c4'), (.90, 'dcd8ea')), ramp(v, (.10, '140a10'), (.32, '562f43'), (.52, '9a6479'), (.70, 'c99ba0'), (.90, 'ebd3cc')), sea_ * .85 + soft(noise(p, 1.1, 3, seed=19.), .05, .5) * .15)
    def ayuvox(p):                                                                             # black water under slow lavender weather
        x, y, z = p; d, sx, sy = storm(p, -.7, .42, .42, .36); turn = f('EXPONENT', d * d * -1.4) * 3.6; c, s_ = f('COSINE', turn), f('SINE', turn); q = [x + (sx * c - sy * s_ - sx) * .22, y + (sx * s_ + sy * c - sy) * .18, z + (sx * s_ + sy * c - sy) * .14]
        w = bend(q, 1.5, .30, detail=5); cloud = noise(w, (1.5, 1.5, 3.1), 10, .60, .4, seed=2.); wisp = noise(bend(q, 3., .14, detail=6), (4., 4., 9.), 9, .64, .5, seed=6.); ground = noise(q, 1.35, 8, .56, seed=12.); land = soft(ground, .10, .18); relief = noise(p, 8., 8, .64, seed=5.)
        sea_ = mix(ramp(relief * .3 + .5, (0., '07070f'), (1., '141330')), ink('3a4072'), soft(ground, -.16, .13)); base = mix(sea_, ramp(relief * .6 + .5, (.1, '4a2018'), (.45, '9a5030'), (.72, 'cf8f5e'), (.95, 'e9c79c')), land); return mix(base, ramp(cloud * .5 + wisp * .25 + .55, (.2, '6f6a9b'), (.6, 'bdb6da'), (.95, 'f4ecec')), soft(cloud * .78 + wisp * .40, -.20, .44))
    def akte(p):                                                                               # layer over layer, cut open
        q = bend(bend(p, .9, .34, detail=3), 3., .05, detail=6); v = noise(q, 1.05, 5, .50, seed=3.) * 7.2 + noise(p, 6., 8, .6, seed=7.) * .22; tooth = f('FRACT', v); own = f('FRACT', f('FLOOR', v) * .377 + .13); fine = noise(p, 15., 8, .66, seed=5.)
        edge = soft(tooth, .0, .10) * soft(tooth, 1., .86); c = ramp(own * .92 + tooth * .08, (.02, '6c3a5e'), (.18, 'b3636a'), (.34, 'cd7a52'), (.50, 'e6ab80'), (.66, 'f3d8c4'), (.80, 'a84a3c'), (.96, '4b2340')); lit = tooth * .34 + fine * .22 + .62 - (1. - edge) * .42; return [k * lit for k in c]
    every = dict(baid=baid, avents=avents, redshot=redshot, clobber=clobber, hunkledger=hunkledger, ayuvox=ayuvox, akte=akte); d = folder('planets')
    for name, look in every.items():
        if mine[3] and name not in mine[3].split(','): continue
        x, y, z, show = sums(name); show(*look([x, z, y])); save(np.clip(light()[..., :3], 0, 1), f'{d}/{name}.png'); print('planet', name, flush=True)

t0 = time.time(); dict(sea=sea, sky=sky, sun=sun_, tabs=tabs, planets=planets)[what](); print('DONE', what, round(time.time() - t0, 1), 's', flush=True)

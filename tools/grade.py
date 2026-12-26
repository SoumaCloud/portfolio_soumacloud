# The colours of the project pictures. Every picture is black and white: the same room, glass and metal. Only the light in it has a colour, the one of its project.
#   python3 tools/grade.py            writes shots/grade-<name>.cube, a colour table for ffmpeg (lut3d)
# Bright and strong colours are held back, so that nothing glares on black.
from math import atan2, cos, degrees, hypot, radians, sin
ORANGE, RED, LAVENDER, WHITE = (57, .98, 1.), (26, .77, 1.), (292, 1.05, .74), (57, 1.08, 0.)      # where the light goes on the colour wheel, how bright and how strong it is there
HUES = dict(baid=LAVENDER, avents=ORANGE, redshot=RED, clobber=RED, hunkledger=WHITE, ayuvox=LAVENDER, akte=ORANGE)
N = 33
lin = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
enc = lambda v: v * 12.92 if v <= .0031308 else 1.055 * v ** (1 / 2.4) - .055
def lab(r, g, b):
    r, g, b = map(lin, (r, g, b))
    l, m, s = (.4122214708 * r + .5363325363 * g + .0514459929 * b) ** (1 / 3), (.2119034982 * r + .6806995451 * g + .1073969566 * b) ** (1 / 3), (.0883024619 * r + .2817188376 * g + .6299787005 * b) ** (1 / 3)
    return .2104542553 * l + .7936177850 * m - .0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .8086757660 * s
def rgb(L, a, b):
    l, m, s = (L + .3963377774 * a + .2158037573 * b) ** 3, (L - .1055613458 * a - .0638541728 * b) ** 3, (L - .0894841775 * a - 1.2914855480 * b) ** 3
    return 4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.7076147010 * s
ease = lambda x: (x := min(max(x, 0), 1)) * x * (3 - 2 * x)
def grade(r, g, b, hue, light, strong):
    L, a, k = lab(r, g, b); C, h = hypot(a, k), degrees(atan2(k, a)) % 360
    w = ease((C - .012) / .05) * ease((130 - h) / 20) * ease((h - 5) / 15)                # how warm it is: red, amber and gold, not silver and not lavender
    h = hue
    L *= 1 + (light - 1) * w; C = (C if C < .07 else .07 + (C - .07) * .84) * strong * w      # what is not warm turns to grey
    if L > .6: L = .6 + (L - .6) * .78
    for _ in range(60):                                                                   # as much colour as the screen can show
        c = rgb(L, C * cos(radians(h)), C * sin(radians(h)))
        if min(c) >= -1e-4 and max(c) <= 1.0001: break
        C *= .97
    return tuple(min(max(enc(max(v, 0)), 0), 1) for v in c)
if __name__ == '__main__':
    amber = (1, .55, .12)
    for name, how in HUES.items():
        assert max(grade(0, 0, 0, *how)) < .001 and max(grade(1, 1, 1, *how)) < .93        # black stays black, white does not glare
        L, a, k = lab(*grade(*amber, *how)); assert hypot(a, k) < .002 if not how[2] else abs(((degrees(atan2(k, a)) - how[0] + 180) % 360) - 180) < 4, name      # the light has the colour of the project
        v = [i / (N - 1) for i in range(N)]
        open(f'shots/grade-{name}.cube', 'w').write(f'LUT_3D_SIZE {N}\n' + ''.join('%.5f %.5f %.5f\n' % grade(r, g, b, *how) for b in v for g in v for r in v))

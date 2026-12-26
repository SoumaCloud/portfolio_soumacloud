// Every project is a planet. Their surfaces are maps made in Blender (tools/stage.py planets); here each one becomes a ball that turns, lit from one side.
// Large they hang in the sky behind him (sky.js), small they circle him on the ring, together with the glass tabs.
import { context, picture, texture } from './gl.js'

// lean of the axis, how much the ground stands out in the light, how much it glows by itself, rings
export const WORLDS = { baid: [.40, 0, 0, 1], avents: [.14, 0, 0, 0], redshot: [-.36, .9, 0, 0], clobber: [.24, .7, 1, 0], hunkledger: [-.12, 1.1, 0, 0], ayuvox: [.38, .35, 0, 0], akte: [-.28, .7, 0, 0] }
const ROW = Object.keys(WORLDS)

// d: from the middle in radii, y down. L: towards the light, x right, y up, z to you. row: its strip on the sheet. e: one step on the map, for the relief. px: one pixel.
// The result is already multiplied by its opacity.
export const world = `
float bright(vec3 c){ return dot(c,vec3(.36,.46,.18)); }
vec3 ground(sampler2D map, vec2 row, vec2 uv, float lod){ return textureLod(map,vec2(uv.x,row.x+clamp(uv.y,.004,.996)*row.y),lod).rgb; }
// A world has one colour, its ground only says how light a place is. One with fire in it is black rock.
vec3 paint(vec3 g, vec3 tint, float fire){ float l=bright(g); return mix(tint*(.05+1.20*smoothstep(.03,.72,l))+vec3(.55)*smoothstep(.60,1.,l),vec3(l*.42),fire); }
float band(float r){ return smoothstep(1.34,1.44,r)*smoothstep(2.26,2.16,r)*(.30+.34*(.5+.5*sin(r*43.))*(.5+.5*sin(r*19.+1.))+.30*smoothstep(1.55,1.80,r))*(1.-.85*smoothstep(.045,.02,abs(r-1.93))); }
vec4 world(sampler2D map, vec2 row, vec2 d, vec3 L, float turn, vec4 own, vec3 tint, float lod, float e, float px){
  float q=dot(d,d), r=sqrt(q); vec3 A=vec3(-sin(own.x)*.93,cos(own.x)*.93,.367), X=normalize(cross(A,vec3(0.,0.,1.))), Z=cross(X,A), c=vec3(0.); float a=0.;
  if(r<1.+px){
    vec3 n=vec3(d.x,-d.y,sqrt(max(1.-q,0.))), m=vec3(dot(n,X),dot(n,A),dot(n,Z)), N=n;
    vec2 uv=vec2((atan(m.x,m.z)+turn)/6.28318,.5-asin(clamp(m.y,-1.,1.))/3.14159); vec3 g=ground(map,row,uv,lod);
    if(own.y>0.){                                                          // light ground lies high, dark ground low
      float h=bright(g), wide=max(sqrt(1.-m.y*m.y),.25); vec3 east=normalize(vec3(m.z,0.,-m.x)), north=cross(m,east);
      vec3 k=normalize(m-(east*(bright(ground(map,row,uv+vec2(e/wide,0.),lod))-h)-north*(bright(ground(map,row,uv+vec2(0.,e*2.),lod))-h))*own.y*4.5);
      N=X*k.x+A*k.y+Z*k.z; }
    float sun=dot(N,L), side=dot(n,L), day=pow(clamp(sun*.94+.06,0.,1.),.82)*smoothstep(-.12,.10,side);
    if(own.w>0.){ float t=-dot(n,A)/dot(L,A); if(t>0.) day*=1.-.8*own.w*band(length(n+L*t)); }          // its rings throw a shadow on it
    float hot=smoothstep(.10,.45,g.r-g.b); c=paint(g,tint,own.z)*day*1.12;
    c+=tint*own.z*hot*(1.05-.45*day);
    float rim=1.-n.z; c+=mix(tint,vec3(1.),.15)*pow(rim,2.8)*smoothstep(-.30,.70,side)*.55+vec3(.15)*pow(rim,4.)*.45;
    a=smoothstep(1.+px,1.-px,r); c*=a; }
  float air=r>1.-px?exp(-(r-1.)*15.)*smoothstep(-.45,.80,dot(normalize(vec3(d.x,-d.y,.2)),L))*.42*(1.-a):0.; c+=mix(tint,vec3(1.),.15)*air*.8; a+=air*.5*(1.-a);
  if(own.w>0.){ vec3 P=vec3(d.x,-d.y,-(d.x*A.x-d.y*A.y)/A.z); float k=length(P), t=dot(P,L);
    if(k>1.3&&k<2.3&&(r>1.||P.z>0.)){ float b=band(k)*own.w, lit=mix(1.,.05,smoothstep(1.10,.86,length(P-L*t))*step(t,0.)); vec3 dust=vec3(.88,.87,.90)*(.34+.60*abs(dot(A,L)))*lit; c=dust*b+c*(1.-b); a=b+a*(1.-b); } }
  return vec4(c,a);
}`

const QUAD = `uniform vec2 uRes,uAt,uHalf; out vec2 vP;
void main(){ vec2 v=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*2.-1.; vP=v; vec2 p=uAt+v*uHalf; gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.); }`
const MAP = [512, 256], SIDES = 41, TILES = 3, WIDE = 6      // the sheet of tabs: 41 sides of 3 tabs, 6 sides in a row (tools/stage.sh)

// Draws planets and tabs into a canvas that may already hold something
export async function createOrbit(canvas, tabs) {
  const [ball, tile, sheet, glass] = await Promise.all([
    context(canvas, `in vec2 vP; uniform sampler2D uMap; uniform vec3 uL,uTint; uniform vec4 uOwn; uniform vec2 uRow; uniform float uTurn,uLod,uPx,uReach,uFade; out vec4 o; ${world}
void main(){ vec2 d=vP*uReach; if(dot(d,d)>uReach*uReach){ o=vec4(0.); return; } o=world(uMap,uRow,d,uL,uTurn,uOwn,uTint,uLod,1.4/${MAP[0]}.,uPx)*uFade; }`, QUAD),
    // A tab turns through ${SIDES} pictures of it; two neighbours are mixed, so it never ticks. On white the glass is darker, or its icon would be lost.
    tabs && context(canvas, `in vec2 vP; uniform sampler2D uMap; uniform float uTab,uSide,uLit,uFade,uDay; out vec4 o;
vec4 side(float s){ vec2 cell=vec2(uTab+${TILES}.*mod(s,${WIDE}.),floor(s/${WIDE}.)), u=clamp(vP*.5+.5,.006,.994); vec4 c=texture(uMap,(cell+u)/vec2(${TILES * WIDE}.,${Math.ceil(SIDES / WIDE)}.)); return vec4(vec3(dot(c.rgb,vec3(.3,.55,.15))*c.a),c.a); }
void main(){ float s=floor(uSide); vec4 c=mix(side(s),side(min(s+1.,${SIDES - 1}.)),uSide-s); c.a=mix(c.a,1.-pow(1.-c.a,3.5),uDay); o=vec4(c.rgb*uLit,c.a)*uFade; }`, QUAD),
    picture('/stage/planets.webp'), tabs && picture('/stage/tabs.webp')
  ])
  const { gl } = ball
  ball.sampler('uMap', 8); texture(gl, 8, sheet, { wrap: ['REPEAT', 'CLAMP_TO_EDGE'], mip: true })
  if (tabs) { tile.sampler('uMap', 9); texture(gl, 9, glass) }
  const draw = () => { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA) }
  return {
    planet({ id, x, y, r, light, turn, tint, fade = 1 }, s) {
      const own = WORLDS[id], reach = own[3] ? 2.3 : 1.4, px = canvas.width / s.w
      ball.set({ uRes: [s.w, s.h], uAt: [x, y], uHalf: [r * reach, r * reach], uReach: reach, uL: light, uTurn: turn, uTint: tint, uOwn: own, uRow: [ROW.indexOf(id) / ROW.length, 1 / ROW.length], uLod: Math.max(0, Math.log2(MAP[0] / 6.283 / (r * px))), uPx: 1 / (r * px), uFade: fade }); draw()
    },
    tab({ at, x, y, half, side, lit, fade = 1 }, s) { tile.set({ uRes: [s.w, s.h], uAt: [x, y], uHalf: [half, half], uTab: at, uSide: side * (SIDES - 1), uLit: lit, uFade: fade, uDay: s.day }); draw() },
    // A flat box, for the pane behind the project in front and for the line around it
    box(x, y, w, h, [r, g, b], a, s) {
      const k = canvas.width / s.w, W = Math.round(w * k), H = Math.round(h * k); if (W < 1 || H < 1) return
      gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.round(x * k), canvas.height - Math.round(y * k) - H, W, H); gl.clearColor(r * a, g * a, b * a, a); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0)
    }
  }
}
// Where the light is for something on the ring: towards the sun in the middle. What passes in front of him would be all night, so the light comes round a little.
export function towards(x, y, depth) { const z = .46 - depth * .30, l = Math.hypot(x, y) || 1, k = Math.sqrt(1 - z * z); return [-x / l * k, (y / l * .4 + .32) * k, z].map((v, i, a) => v / Math.hypot(...a)) }

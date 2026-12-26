// The name, frozen. The letters are drawn once, measured inwards from their edge, and lit as a block of cracked ice.
// The opening is cut like a film studio's: the work flips past inside the letters while the camera pulls back from them. They are this same ice from the first picture to the last.
import { context, fields, picture, texture } from './gl.js'

const PAD = 48

// How far each inked pixel is from the edge of its letter (two sweeps, close enough to a true distance)
function depth(alpha, w, h) {
  const d = new Float32Array(w * h), D = Math.SQRT2
  for (let i = 0; i < d.length; i++) d[i] = alpha[i * 4 + 3] > 127 ? 1e6 : 0
  const pass = (i, a, b, c, e) => { if (d[i]) d[i] = Math.min(d[i], d[a] + 1, d[b] + 1, d[c] + D, d[e] + D) }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; pass(i, i - 1, i - w, i - w - 1, i - w + 1) }
  for (let y = h - 2; y > 0; y--) for (let x = w - 2; x > 0; x--) { const i = y * w + x; pass(i, i + 1, i + w, i + w + 1, i + w - 1) }
  return d
}
// The name as a map: opacity is the ink, brightness the way to the nearest edge. PAD of empty space on every side.
// Measuring it takes a while, so a map that is fine enough is used again: the opening and the page show the same name.
let kept
function letters(title, scale) {
  const size = `${title.offsetWidth} ${title.offsetHeight}`
  if (kept?.size === size && kept.scale >= scale) return kept
  const W = Math.ceil((title.offsetWidth + PAD * 2) * scale), H = Math.ceil((title.offsetHeight + PAD * 2) * scale), g = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true })
  pen(g, title, (title.offsetWidth / 2 + PAD) * scale, (title.offsetHeight / 2 + PAD) * scale, scale)
  const img = g.getImageData(0, 0, W, H), d = depth(img.data, W, H); let most = 1
  for (const v of d) if (v > most) most = v
  for (let i = 0; i < d.length; i++) img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = Math.min(d[i] / most, 1) * 255
  return kept = { size, scale, img }
}

// p: a place on the map, in pixels of the page. big, small: the crystals there. The colour comes back lit, n is how the surface lies.
const ICE = `${fields}
uniform vec2 uText,uSun; uniform vec3 uTint; uniform float uT,uDay,uRise; uniform sampler2D uMap;
vec2 map(vec2 p){ return texture(uMap,p/(uText+${PAD * 2}.)).ra; }
vec2 warp(vec2 p, float k){ return p+(vec2(vn(p/(19.*k)),vn(p/(19.*k)+9.))-.5)*13.*k; }
vec3 ice(vec2 p, float d, vec2 lean, vec4 big, vec4 small, float k, out vec3 n, out float crack, out float sun){
  vec2 bevel=-vec2(map(p+vec2(1.5,0.)).x-map(p-vec2(1.5,0.)).x, map(p+vec2(0.,1.5)).x-map(p-vec2(0.,1.5)).x)*3.2;
  n=normalize(vec3(bevel+lean,1.));
  float up=dot(n.xy,vec2(-.35,-.94)), body=.58+up*.62+(hash(big.zw+2.)-.5)*.20+(hash(small.zw+6.)-.5)*.10;      // light from above, a little from the left
  vec3 deep=vec3(.120,.145,.190), clear=vec3(.56,.61,.69), white=vec3(.95,.96,.98);
  vec3 col=mix(deep,clear,smoothstep(.12,.62,body)); col=mix(col,white,smoothstep(.58,1.05,body));
  col=mix(col,vec3(.74,.77,.82),smoothstep(.52,.80,fbm(p/(26.*k)+3.))*.45);                                    // trapped air
  crack=smoothstep(.055,.0,big.y-big.x)*.85+smoothstep(.05,.0,small.y-small.x)*.22; col+=crack*vec3(.50,.53,.58)*.68;
  float rim=smoothstep(.30,.02,d); col=mix(col,white,rim*.52); col+=smoothstep(.62,.95,vn(p/1.7))*rim*.22;      // frost along every edge
  vec2 s=uSun-p; sun=pow(max(dot(n,normalize(vec3(s/max(length(s),1.),.55))),0.),7.)*uRise;                     // the sun shines through it
  col=mix(col,vec3(.96,.96,.95),sun*.50*smoothstep(.0,.35,d+.1));
  vec2 gc=floor(p/(17.*k)), gp=(fract(p/(17.*k))-.5)*17.*k; float gh=hash(gc+.4), tw=pow(max(sin(uT*(.7+gh)+gh*60.),0.),24.)*step(.84,gh);
  col+=tw*(exp(-abs(gp.x)*2.2-abs(gp.y)*.28)+exp(-abs(gp.y)*2.2-abs(gp.x)*.28))*.7;                             // glints
  return col;
}
// On white paper the same block turns to black ice
vec3 ink(vec3 col, float sun){ float g=dot(col,vec3(.3,.5,.2)); return mix(vec3(.018),vec3(.21,.21,.22),smoothstep(.54,.88,g))+smoothstep(.84,1.35,g)*vec3(.52)+vec3(.45)*sun; }
vec2 tip(vec4 c, float by){ return (vec2(hash(c.zw+2.),hash(c.zw+8.))-.5)*by; }`

export async function createIce(title) {
  const canvas = Object.assign(document.createElement('canvas'), { className: 'ice' }); canvas.ariaHidden = 'true'
  const c = await context(canvas, `${ICE}
uniform vec2 uSize; uniform float uScale; out vec4 o;
void main(){
  vec2 p=vec2(gl_FragCoord.x,uSize.y*uScale-gl_FragCoord.y)/uScale, m=map(p);
  if(m.y<.004){ o=vec4(0.); return; }
  float k=uText.y/150., crack, sun; vec3 n; vec2 w=warp(p,k); vec4 big=cells(w/(34.*k)), small=cells(w/(12.*k)+4.);      // k: the cracks grow with the letters
  vec3 col=ice(p,m.x,tip(big,.95)+tip(small,.42),big,small,k,n,crack,sun);
  o=vec4(mix(clamp(col,0.,1.),ink(col,sun),uDay),m.y);
}`)
  const { gl } = c
  title.append(canvas)
  let w = 0, h = 0, scale = 1, map
  return {
    resize() {
      w = title.offsetWidth + PAD * 2; h = title.offsetHeight + PAD * 2; scale = Math.min(devicePixelRatio, 2)
      Object.assign(canvas.style, { width: `${w}px`, height: `${h}px`, left: `${-PAD}px`, top: `${-PAD}px` })
      c.size(w, h, scale); gl.deleteTexture(map ?? null); map = texture(gl, 0, letters(title, scale).img); c.sampler('uMap', 0)
    },
    render(s) {
      const r = title.getBoundingClientRect()
      gl.clear(gl.COLOR_BUFFER_BIT)
      c.set({ uSize: [w, h], uText: [w - PAD * 2, h - PAD * 2], uScale: scale, uSun: [s.sx - r.left + PAD, s.sy - r.top + PAD], uTint: s.tint, uT: s.t, uDay: s.day, uRise: s.rise })
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
  }
}

// Writes the text of an element around a point of a 2D canvas, in its own typeface.
// Safari paints these wide letters narrow, so they are stretched to the width they have on the page.
export function pen(g, el, x, y, scale = 1) {
  const css = getComputedStyle(el), px = v => (parseFloat(v) || 0) * scale, text = el.textContent
  g.font = `${css.fontWeight} expanded ${px(css.fontSize)}px ${css.fontFamily}`
  if ('fontStretch' in g) g.fontStretch = 'expanded'
  g.letterSpacing = `${px(css.letterSpacing)}px`; g.wordSpacing = `${px(css.wordSpacing)}px`
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'
  const wide = (el.offsetWidth * scale - px(css.paddingLeft) * 2) / g.measureText(text).width
  g.setTransform(wide > 1.02 ? wide : 1, 0, 0, 1, x, y); g.fillText(text, 0, 0); g.resetTransform()
}

const COLS = 4, CW = 640, CH = 400, STEP = 5      // STEP: how much finer the crystals are one level further in
export async function createOpening(canvas, title, pictures) {
  const shots = await Promise.all(pictures.map(picture)), rows = Math.ceil(shots.length / COLS), sheet = Object.assign(document.createElement('canvas'), { width: COLS * CW, height: rows * CH }), draw = sheet.getContext('2d')
  shots.forEach((im, i) => { const k = Math.max(CW / im.width, CH / im.height), w = im.width * k, h = im.height * k; draw.save(); draw.beginPath(); draw.rect(i % COLS * CW, Math.floor(i / COLS) * CH, CW, CH); draw.clip(); draw.drawImage(im, i % COLS * CW + (CW - w) / 2, Math.floor(i / COLS) * CH + (CH - h) * .3, w, h); draw.restore() })
  const c = await context(canvas, `${ICE}
uniform vec2 uRes,uAt; uniform float uScale,uZoom,uPage,uFull,uReel,uBars; uniform sampler2D uSheet; out vec4 o;
vec3 shot(float n, vec2 u){ n=mod(n,${shots.length}.); vec2 c=vec2(mod(n,${COLS}.),floor(n/${COLS}.)); return textureLod(uSheet,(c+clamp(u,.004,.996))/vec2(${COLS}.,${rows}.),0.).rgb; }
// The pages are black and white. Every third one is printed in halftone dots, white or orange.
vec3 page(float n, vec2 u, vec2 p){
  float l=dot(shot(n*5.,u),vec3(.36,.46,.18)), k=mod(n,3.), a=.4+n; if(k<1.5) return vec3(pow(l,.80)*1.16);
  mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a)); vec2 g=fract(m*p/7.)-.5;
  float dot_=smoothstep(.08,-.04,length(g)-sqrt(clamp(l*2.1+.04,0.,1.))*.64), which=mod(n,2.); vec3 ink=which<1.?vec3(.961,.541,.212):vec3(.94);
  return mix(ink*.08,ink,dot_);
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y*uScale-gl_FragCoord.y)/uScale; vec4 f=vec4(0.);
  if(uReel>0.){
    vec2 m=(p-uAt)/uZoom+uText*.5+${PAD}.; vec2 q=all(greaterThan(m,vec2(0.)))&&all(lessThan(m,uText+${PAD * 2}.))?map(m):vec2(0.);
    float w=.5*fwidth(q.y)+.001, on=mix(smoothstep(.5-w,.5+w,q.y),q.y,step(uZoom,1.01));      // at the end it lies exactly on the name of the page
    f=vec4(0.,0.,0.,uReel);
    if(on>0.){
      // However near the camera is, the crystals keep their size on the screen: finer ones grow out of the coarse ones
      float k=uText.y/150., level=log(max(uZoom,1.))/log(${STEP}.), l=floor(level), t=smoothstep(0.,1.,fract(level)), fine=pow(${STEP}.,l), crack, sun; vec3 n; vec2 v=warp(m,k/fine);
      vec4 big=cells(v*fine/(34.*k)), next=cells(v*fine*${STEP}./(34.*k)), small=cells(v*fine/(12.*k)+4.); vec2 lean=mix(tip(big,.95)+tip(small,.42),tip(next,.95),t);
      vec3 col=ice(m,q.x,lean,t<.5?big:next,small,k,n,crack,sun);
      // Pages turn from right to left; the turning edge bends and throws a shadow. Every crystal breaks the picture behind it a little.
      float leaf=floor(uPage), s=fract(uPage); vec2 u=(p-uRes*.5)/max(uRes.x/1.6,uRes.y)/vec2(1.6,1.)+.5+n.xy*.030;
      float edge=1.15-1.3*smoothstep(0.,.82,s)+.05*sin(u.y*3.1), under=step(edge,u.x); vec2 b=u; b.x=mix(u.x,edge-(edge-u.x)*1.5,step(edge-.16,u.x)*(1.-under));
      vec3 pic=mix(page(leaf,b,p),page(leaf+1.,u,p),under)*(1.-.65*smoothstep(.14,.0,abs(u.x-edge))*mix(1.,.5,under));
      // It is ice all the way. What is frozen in it shows best from close up, and fades as the camera moves away
      float lum=dot(col,vec3(.3,.5,.2)), share=mix(.30,.80,smoothstep(.2,2.8,log(uZoom)))*uFull; vec3 frozen=col*(1.-share*1.06)+pic*min(.62+.66*lum,1.)*share*1.08+crack*vec3(.36)*.5*share;
      // A line of light runs through the letters as they settle
      col=frozen; col+=smoothstep(60.,0.,abs(p.x-p.y*.4-mix(-200.,uRes.x*1.3,smoothstep(.35,1.,1.-uReel))))*step(uZoom,1.02)*.30*uReel;
      col=mix(clamp(col,0.,1.),ink(col,sun),uDay*smoothstep(.55,.2,uReel));
      float a=on+(1.-on)*f.a; f=vec4(col*on/max(a,.001),a); }
  }
  if(uBars>0.&&min(p.y,uRes.y-p.y)<uBars*uRes.y*.11) f=vec4(0.,0.,0.,1.);
  o=f;
}`)
  const { gl } = c
  c.sampler('uSheet', 1); texture(gl, 1, sheet)
  let text = [1, 1], into = 0, map, scale = 1
  return {
    resize(w, h, dpr) {
      scale = dpr; c.size(w, h, scale); text = [title.offsetWidth, title.offsetHeight]
      const { img: m, scale: fine } = letters(title, Math.min(2048 / text[0], 3)); gl.deleteTexture(map ?? null); map = texture(gl, 0, m); c.sampler('uMap', 0)
      // The camera starts inside the widest stroke on the middle line
      const row = Math.round(m.height / 2) * m.width; let run = 0, most = 0
      for (let x = 0; x < m.width; x++) { run = m.data[(row + x) * 4 + 3] > 200 ? run + 1 : 0; if (run > most) { most = run; into = (x - run / 2) / fine - PAD - text[0] / 2 } }
    },
    // o: page, near (1 = inside the letters, 0 = away from them), full (1 = the pages show), reel (1 = shown), bars
    render(s, o) {
      const r = title.getBoundingClientRect(), z = Math.exp(4.5 * o.near ** 1.25), cx = r.left + r.width / 2, cy = r.top + r.height / 2
      gl.clear(gl.COLOR_BUFFER_BIT)
      c.set({ uRes: [s.w, s.h], uScale: scale, uAt: [cx - into * (z - 1), cy], uText: text, uSun: [s.sx - r.left + PAD, s.sy - r.top + PAD], uTint: s.tint, uT: s.t, uDay: s.day, uRise: s.rise, uZoom: z, uPage: o.page, uFull: o.full, uReel: o.reel, uBars: o.bars })
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
  }
}

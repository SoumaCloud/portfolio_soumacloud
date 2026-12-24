// The name, frozen. The letters are drawn once, measured inwards from their edge, and lit as a block of cracked ice.
import { context, fields } from './gl.js'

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

export async function createIce(title) {
  const canvas = Object.assign(document.createElement('canvas'), { className: 'ice' }); canvas.ariaHidden = 'true'
  const c = await context(canvas, `${fields}
uniform vec2 uSize,uText,uMouse,uSun; uniform vec3 uTint; uniform float uT,uWrite,uDay,uRise,uScale; uniform sampler2D uMap; out vec4 o;
vec2 map(vec2 p){ return texture(uMap,p/uSize).ra; }
void main(){
  vec2 p=vec2(gl_FragCoord.x,uSize.y*uScale-gl_FragCoord.y)/uScale;
  float a=map(p).y; if(a<.004){ o=vec4(0.); return; }
  float d=map(p).x, k=uText.y/150.;                                  // k: the cracks grow with the letters
  vec2 bevel=-vec2(map(p+vec2(1.5,0.)).x-map(p-vec2(1.5,0.)).x, map(p+vec2(0.,1.5)).x-map(p-vec2(0.,1.5)).x)*3.2;
  vec2 w=p+(vec2(vn(p/(19.*k)),vn(p/(19.*k)+9.))-.5)*13.*k;
  vec4 big=cells(w/(34.*k)), small=cells(w/(12.*k)+4.);
  vec2 t1=vec2(hash(big.zw+2.),hash(big.zw+8.))-.5, t2=vec2(hash(small.zw+1.),hash(small.zw+6.))-.5;
  vec3 n=normalize(vec3(bevel+t1*.95+t2*.42,1.));
  // Freezing: crystal by crystal, from the first letter to the last
  float order=(p.x-${PAD}.)/uText.x, age=uWrite-order*.92-hash(small.zw+3.)*.13;
  float on=smoothstep(0.,.035,age), fresh=1.-smoothstep(.02,.34,age);

  float up=dot(n.xy,vec2(-.35,-.94));                                // light from above, a little from the left
  float body=.60+up*.62+t1.x*.20+t2.y*.10;
  vec3 deep=vec3(.30,.38,.66), clear=vec3(.72,.81,.98), white=vec3(.985,.99,1.);
  vec3 col=mix(deep,clear,smoothstep(.12,.62,body)); col=mix(col,white,smoothstep(.55,1.02,body));
  float cloud=fbm(p/(26.*k)+3.);                                     // trapped air
  col=mix(col,vec3(.90,.94,1.),smoothstep(.52,.80,cloud)*.55);
  float crack=smoothstep(.055,.0,big.y-big.x)*.85+smoothstep(.05,.0,small.y-small.x)*.22;
  col+=crack*vec3(.62,.70,.85)*.75;
  float rim=smoothstep(.30,.02,d); col=mix(col,white,rim*.62);        // frost along every edge
  col+=smoothstep(.62,.95,vn(p/1.7))*rim*.35;
  // The sun shines through it, and the pointer is a lamp
  vec2 s=uSun-p; float sun=pow(max(dot(n,normalize(vec3(s/max(length(s),1.),.55))),0.),7.);
  col=mix(col,uTint*vec3(1.15,1.02,.85)+.12,sun*.62*uRise*smoothstep(.0,.35,d+.1));
  vec2 m=uMouse-p; float lamp=exp(-dot(m,m)/20000.); col+=lamp*(.19+pow(max(dot(n,normalize(vec3(m,70.))),0.),20.)*.6);
  // Glints
  vec2 gc=floor(p/(17.*k)), gp=(fract(p/(17.*k))-.5)*17.*k; float gh=hash(gc+.4);
  float tw=pow(max(sin(uT*(.7+gh)+gh*60.),0.),24.)*step(.84,gh);
  col+=tw*(exp(-abs(gp.x)*2.2-abs(gp.y)*.28)+exp(-abs(gp.y)*2.2-abs(gp.x)*.28));
  col+=fresh*vec3(.5,.6,.8);
  // On white paper the same block turns to black ice
  float g=dot(col,vec3(.3,.5,.2));
  vec3 ink=mix(vec3(.020,.018,.030),vec3(.20,.18,.30),smoothstep(.62,.98,g))+smoothstep(.95,1.5,g)*vec3(.55,.55,.62)+uTint*sun*.55*uRise;
  o=vec4(mix(clamp(col,0.,1.),ink,uDay), a*on);
}`)
  const { gl } = c
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  for (const [k, v] of [['MIN_FILTER', gl.LINEAR], ['MAG_FILTER', gl.LINEAR], ['WRAP_S', gl.CLAMP_TO_EDGE], ['WRAP_T', gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], v)
  title.append(canvas)
  let w = 0, h = 0, text = [1, 1], scale = 1
  return {
    resize() {
      const css = getComputedStyle(title), tw = title.offsetWidth, th = title.offsetHeight
      w = tw + PAD * 2; h = th + PAD * 2; text = [tw, th]; scale = Math.min(devicePixelRatio, 2)
      Object.assign(canvas.style, { width: `${w}px`, height: `${h}px`, left: `${-PAD}px`, top: `${-PAD}px` })
      const W = Math.ceil(w * scale), H = Math.ceil(h * scale), g = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true })
      pen(g, css, scale); g.fillText(title.textContent, w / 2 * scale, h / 2 * scale)
      const img = g.getImageData(0, 0, W, H), d = depth(img.data, W, H), most = d.reduce((m, v) => Math.max(m, v), 1)
      for (let i = 0; i < d.length; i++) img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = Math.min(d[i] / most, 1) * 255
      c.size(w, h, scale)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
    },
    render(s) {
      const r = title.getBoundingClientRect(), x = r.left - PAD, y = r.top - PAD
      gl.clear(gl.COLOR_BUFFER_BIT)
      c.set({ uSize: [w, h], uText: text, uScale: scale, uMouse: [s.mx - x, s.my - y], uSun: [s.sx - x, s.sy - y], uTint: s.tint, uT: s.t, uWrite: s.write, uDay: s.day, uRise: s.rise })
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
  }
}

// Sets a 2D canvas to the typeface of an element, centred
export function pen(g, css, scale = 1) {
  g.font = `${css.fontWeight} expanded ${parseFloat(css.fontSize) * scale}px ${css.fontFamily}`
  if ('fontStretch' in g) g.fontStretch = 'expanded'
  g.letterSpacing = `${(parseFloat(css.letterSpacing) || 0) * scale}px`; g.wordSpacing = `${(parseFloat(css.wordSpacing) || 0) * scale}px`
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'
}

// The opening, cut like a film studio's: the work flips past inside the letters while the camera pulls back from them.
// Then frost creeps over the lens, and the sun melts it from the middle.
const COLS = 4, CW = 640, CH = 400
export async function createOpening(canvas, title, pictures) {
  const shots = await Promise.all(pictures.map(async src => { const i = new Image(); i.src = src; await i.decode(); return i }))
  const rows = Math.ceil(shots.length / COLS), sheet = Object.assign(document.createElement('canvas'), { width: COLS * CW, height: rows * CH }), draw = sheet.getContext('2d')
  shots.forEach((im, i) => { const k = Math.max(CW / im.width, CH / im.height), w = im.width * k, h = im.height * k; draw.save(); draw.beginPath(); draw.rect(i % COLS * CW, Math.floor(i / COLS) * CH, CW, CH); draw.clip(); draw.drawImage(im, i % COLS * CW + (CW - w) / 2, Math.floor(i / COLS) * CH + (CH - h) * .3, w, h); draw.restore() })
  const c = await context(canvas, `${fields}
uniform vec2 uRes,uSun,uAt,uText; uniform vec3 uTint; uniform float uGrow,uMelt,uScale,uZoom,uPage,uReel,uBars,uWrite; uniform sampler2D uSheet,uMask; out vec4 o;
vec3 shot(float n, vec2 u){ n=mod(n,${shots.length}.); vec2 c=vec2(mod(n,${COLS}.),floor(n/${COLS}.)); return texture(uSheet,(c+clamp(u,.004,.996))/vec2(${COLS}.,${rows}.)).rgb; }
// Every third page is printed: halftone dots in one ink
vec3 page(float n, vec2 u, vec2 p){
  vec3 c=shot(n*5.,u); float k=mod(n,3.); if(k<1.5) return pow(c,vec3(.68))*1.28;
  float l=dot(c,vec3(.3,.55,.15)), a=.4+n; mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a)); vec2 g=fract(m*p/7.)-.5;
  float dot_=smoothstep(.08,-.04,length(g)-sqrt(clamp(l*2.1+.04,0.,1.))*.64); vec3 ink=mod(n,2.)<1.?vec3(1.,.50,.14):vec3(.62,.74,1.);
  return mix(ink*.10,mix(ink,vec3(1.),.12),dot_);
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y*uScale-gl_FragCoord.y)/uScale; float S=min(uRes.x,uRes.y);
  vec4 f=vec4(0.);
  if(uGrow>0.){
    // Plates of ice lock together from the edges inwards; each one is a little early or late
    vec2 q=min(p,uRes-p)/S; float e=min(q.x,q.y)+.30*q.x*q.y;
    vec2 w=p+(vec2(vn(p/90.),vn(p/90.+9.))-.5)*16.; vec4 a=cells(w/vec2(150.,112.)), b=cells(w/vec2(46.,38.)+5.);
    float g=uGrow*.44-e+(hash(a.zw+1.)-.5)*.17+(hash(b.zw+2.)-.5)*.05+(fbm(p/150.)-.5)*.22;
    float r=distance(p,uSun)/length(uRes), m=uMelt*1.3-r+(hash(b.zw+4.)-.5)*.10+(hash(a.zw+6.)-.5)*.08; g=min(g,-m*1.5);
    float on=smoothstep(0.,.03,g), thick=smoothstep(0.,.34,g);
    float edge1=smoothstep(.022,.0,a.y-a.x), edge2=smoothstep(.035,.0,b.y-b.x), glow=smoothstep(.34,.0,a.y-a.x), snow=smoothstep(.52,.85,fbm(p/vec2(9.,26.))), tilt=hash(a.zw+3.), facet=hash(b.zw+7.);
    float al=on*(.07+.20*thick+.20*tilt*thick+.12*facet*thick+edge1*.62+edge2*.20+glow*glow*.24+snow*.14*thick);
    float wet=smoothstep(.045,.0,abs(m))*step(.001,uMelt)*on;
    f=vec4(mix(vec3(.34,.56,1.),vec3(.96,.98,1.),clamp(.05+tilt*.40+facet*.20+edge1*.8+glow*.35+snow*.3,0.,1.))+uTint*wet*.8, clamp(al+wet*.3,0.,.90));
  }
  if(uReel>0.){
    // Pages turn from right to left; the turning edge bends and throws a shadow
    float n=floor(uPage), t=fract(uPage); vec2 u=(p-uRes*.5)/max(uRes.x/1.6,uRes.y)/vec2(1.6,1.)+.5;
    float edge=1.15-1.3*smoothstep(0.,.82,t)+.05*sin(u.y*3.1), under=step(edge,u.x); vec2 v=u; v.x=mix(u.x,edge-(edge-u.x)*1.5,step(edge-.16,u.x)*(1.-under));
    vec3 c=mix(page(n,v,p),page(n+1.,u,p),under); c*=1.-.65*smoothstep(.14,.0,abs(u.x-edge))*mix(1.,.5,under);
    vec2 m=(p-uAt)/uZoom/uText+.5; float ink=all(greaterThan(m,vec2(0.)))&&all(lessThan(m,vec2(1.)))?texture(uMask,m).a:0.;
    float w=.5*fwidth(ink)+.001; ink=smoothstep(.5-w,.5+w,ink);
    // A line of light runs through the letters as they settle
    float shine=smoothstep(60.,0.,abs(p.x-p.y*.4-mix(-200.,uRes.x*1.3,smoothstep(.35,1.,1.-uReel))))*step(uZoom,1.02);
    // Letter by letter the film gives way to the ice underneath
    float held=1.-smoothstep(0.,.10,uWrite-m.x*.92-hash(floor(p/9.))*.13);
    f=mix(f,vec4((c+shine)*ink,1.),mix(uReel,held,ink));
  }
  if(uBars>0.&&min(p.y,uRes.y-p.y)<uBars*uRes.y*.11) f=vec4(0.,0.,0.,1.);
  o=f;
}`)
  const { gl } = c, scale = Math.min(devicePixelRatio, 1.5)
  const tex = (unit, name, image) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.uniform1i(gl.getUniformLocation(c.prog, name), unit); for (const [k, v] of [['MIN_FILTER', gl.LINEAR], ['MAG_FILTER', gl.LINEAR], ['WRAP_S', gl.CLAMP_TO_EDGE], ['WRAP_T', gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], v); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image) }
  tex(0, 'uSheet', sheet)
  let text = [1, 1], into = 0, ready = false
  return {
    resize(w, h) {
      c.size(w, h, scale); text = [title.offsetWidth, title.offsetHeight]
      const k = 2048 / text[0], m = Object.assign(document.createElement('canvas'), { width: 2048, height: Math.ceil(text[1] * k) }), g = m.getContext('2d')
      pen(g, getComputedStyle(title), k); g.fillText(title.textContent, 1024, m.height / 2)
      // The camera starts inside the widest stroke on the middle line
      const row = g.getImageData(0, m.height * .5 | 0, 2048, 1).data; let run = 0, most = 0
      for (let x = 0; x < 2048; x++) { run = row[x * 4 + 3] > 200 ? run + 1 : 0; if (run > most) { most = run; into = ((x - run / 2) / 2048 - .5) * text[0] } }
      tex(1, 'uMask', m); ready = true
    },
    // o: page, zoom, reel (1 = shown), bars, grow, melt
    render(s, o) {
      if (!ready) return
      const r = title.getBoundingClientRect(), z = o.zoom, cx = r.left + r.width / 2, cy = r.top + r.height / 2
      gl.clear(gl.COLOR_BUFFER_BIT)
      c.set({ uRes: [s.w, s.h], uSun: [s.sx, s.sy], uTint: s.tint, uScale: scale, uAt: [cx - into * (z - 1), cy], uText: text, uZoom: z, uPage: o.page, uReel: o.reel, uBars: o.bars, uGrow: o.grow, uMelt: o.melt, uWrite: s.write })
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
  }
}

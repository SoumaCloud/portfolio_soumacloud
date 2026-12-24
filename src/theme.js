// Black or white. Living black ooze pours out of the switch, swallows the page, and tears off in strands.
import { context, fields, goo } from './gl.js'

const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches
let scene = null, busy = false

async function create() {
  const canvas = Object.assign(document.createElement('canvas'), { className: 'ooze' }); canvas.ariaHidden = 'true'
  const c = await context(canvas, `${fields}${goo}
uniform vec2 uRes,uO; uniform float uT,uIn,uOut,uScale; out vec4 o;
float field(vec2 p){
  vec2 d=p-uO; float l=length(d), r=l/length(max(uO,uRes-uO)); vec2 dir=d/max(l,1.);
  // Going out: long fingers run ahead of the mass
  float f=vn(dir*5.5+r*2.2+3.), g=vn(dir*13.+r*4.-uT*.5+11.);
  float cover=uIn*1.75-r-.12+(pow(f,2.6)*.95+pow(g,3.)*.42-.18)*min(uIn*2.2,1.)+(vn(p/38.+uT)-.5)*.035;
  // Letting go: holes open and leave strands, the far side first
  vec2 w=p+(vec2(vn(p/90.+uT*.3),vn(p/90.+7.-uT*.3))-.5)*120.;
  vec4 k=cells(w/vec2(150.,190.));
  float go=clamp(uOut*2.3-(1.-r)*1.15+(vn(p/170.+4.)-.5)*.35,0.,1.2);
  return min(cover, mix(1.05,-.03,go)-(k.y-k.x)*1.05);
}
float height(vec2 p){ float f=clamp(field(p)/.16,0.,1.); return sqrt(1.-(1.-f)*(1.-f))*15.+(vn(vec2(p.x+p.y*.5,p.y-p.x*.4)/vec2(330.,150.)+uT*.35)*96.+vn(p/vec2(120.,64.)-uT*.5)*15.)*f; }
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y*uScale-gl_FragCoord.y)/uScale; float f=field(p);
  if(f<=0.){ o=vec4(0.,0.,0.,smoothstep(-.05,0.,f)*.35*(1.-uOut)); return; }                  // a soft shadow ahead of it
  float h=height(p); vec3 n=normalize(vec3(h-height(p+vec2(1.5,0.)),-(h-height(p+vec2(0.,1.5))),1.5));
  o=vec4(goo(n,vec3(1.,.54,.17)),smoothstep(0.,.012,f));
}`)
  document.body.append(canvas)
  const scale = Math.min(devicePixelRatio, 1.25)
  return (x, y, slowIn, change) => new Promise(done => {
    const w = innerWidth, h = innerHeight, [a, b] = slowIn ? [1150, 750] : [620, 1350]
    canvas.style.display = 'block'; c.size(w, h, scale)
    let began = 0, changed = false
    requestAnimationFrame(function step(now) {
      began ||= now
      const t = now - began, i = Math.min(t / a, 1), u = Math.min(Math.max((t - a - 90) / b, 0), 1)
      if (i === 1 && !changed) { changed = true; change() }
      c.gl.clear(c.gl.COLOR_BUFFER_BIT)
      c.set({ uRes: [w, h], uO: [x, y], uT: t / 1000, uIn: i * i * (1.8 - .8 * i), uOut: u * u * (3 - 2 * u), uScale: scale })
      c.gl.drawArrays(c.gl.TRIANGLES, 0, 3)
      if (u < 1) return requestAnimationFrame(step)
      canvas.style.display = 'none'; done()
    })
  })
}

export function setupTheme(button) {
  const set = white => {
    if (white) root.dataset.theme = 'light'; else delete root.dataset.theme
    try { localStorage.theme = white ? 'light' : 'dark' } catch {}
    document.querySelector('meta[name=theme-color]').content = white ? '#f7f6f9' : '#020203'
    label(); dispatchEvent(new Event('themechange'))
  }
  const label = () => button.setAttribute('aria-pressed', root.dataset.theme === 'light')
  label()
  // Ready before it is needed, so the first press answers at once
  const ready = () => scene ??= create().catch(e => { console.warn('No WebGL ooze, switching directly.', e); return null })
  if (!still) { setTimeout(ready, 2500); button.addEventListener('pointerenter', ready) }
  button.addEventListener('click', async () => {
    if (busy) return
    const white = root.dataset.theme !== 'light'
    if (still) return set(white)
    busy = true
    try {
      const r = button.getBoundingClientRect()
      const pour = await ready()
      if (pour) await pour(r.left + r.width / 2, r.top + r.height / 2, !white, () => set(white)); else set(white)
    } catch (e) { console.warn('The ooze stopped, switching directly.', e); if ((root.dataset.theme === 'light') !== white) set(white) }
    busy = false
  })
}

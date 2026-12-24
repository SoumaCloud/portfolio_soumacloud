// Renders the project pictures: one still life each, traced light by light (no stock, no AI).
// node tools/render.mjs [name|all] [samples] [width]   ->  shots/r-<name>.png, and public/work/art-<name>.webp at full size
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const scenes = {
  // Two agents reach for one memory. The memory is glass, with its record alight inside.
  baid: { tint: [.80, .81, 1], cam: [1.0, 1.55, 8.6], at: [0, 1.12, 0], sun: [-.03, .05], map: `
    vec3 q=p-vec3(0.,1.02,0.); q.xz*=rot(.62); vec3 k=q; k.xy*=rot(.5); k.yz*=rot(.4); float c=rb(k,vec3(.27),.04);
    add(max(rb(q,vec3(.86),.10),.004-c), GLASS); add(c, CORE);
    add(length(p-vec3(-2.25,1.02,.35))-.50, ORANGE); add(length(p-vec3(2.25,1.02,-.25))-.50, BLUE);
    add(rod(p,vec3(-1.8,1.02,.30),vec3(-1.0,1.02,.1),.045), CHROME); add(rod(p,vec3(1.8,1.02,-.2),vec3(1.0,1.02,-.05),.045), CHROME);` },
  // Load climbs. The part that has not happened yet is glass, and the alarm is already lit before the limit.
  avents: { tint: [1, .50, .13], cam: [-2.3, 1.5, 8.9], at: [.05, 1.26, 0], sun: [.13, .055], map: `
    float hs[9]=float[9](.42,.62,.55,.86,.80,1.12,1.50,1.94,2.45); int i=int(clamp(floor((p.x+2.79)/.62),0.,8.));
    for(int j=max(i-1,0);j<=min(i+1,8);j++){ float h=hs[j]*.5; add(rb(p-vec3(-2.48+.62*float(j),h+.02,0.),vec3(.23,h,.23),.03), j>5?GLASS:DARK); }
    add(rod(p,vec3(-3.4,1.74,-.55),vec3(3.4,1.74,-.55),.016), WHITE);
    vec3 a=p-vec3(-2.48+.62*5.,1.42,0.); a.xz*=rot(.6); add(rb(a,vec3(.16),.02), ORANGEGLOW);` },
  // The test, locked.
  redshot: { tint: [1, .24, .17], cam: [-1.6, 1.35, 8.6], at: [0, 1.28, 0], sun: [.05, .045], map: `
    vec3 q=p; q.xz*=rot(-.28); vec3 b=q-vec3(0.,.86,0.);
    float key=min(length(b.xy-vec2(0.,.14))-.15, max(abs(b.x)-.06, abs(b.y+.14)-.24));
    add(max(rb(b,vec3(.98,.80,.36),.12),-key), GLASS);
    vec3 s=q-vec3(0.,1.72,0.); s.y-=clamp(s.y,-.3,.42); float y=max(s.y,0.); add(max(length(vec2(length(vec2(s.x,y))-.58,s.z))-.135,1.2-p.y), CHROME);
    add(max(key, abs(b.z)-.10), CORE);` },
  // Every fact is linked to the one before it, so the bad link shows.
  clobber: { tint: [.30, .52, 1], cam: [.6, 1.35, 9.8], at: [0, 1.24, 0], sun: [-.06, .05], map: `
    vec3 q=p-vec3(0.,1.28,0.); q.xy*=rot(-.16); q.xz*=rot(.24);
    for(int j=0;j<5;j++){ vec3 k=q-vec3((float(j)-2.)*1.16,0.,0.); if(j%2==1) k=k.xzy; k.yz*=rot(.42);
      k.x-=clamp(k.x,-.34,.34); add(length(vec2(length(k.xy)-.42,k.z))-.135, j==3?ORANGEGLOW:j%2==0?CHROME:GLASS); }` },
  // A stack of changes, and the one nobody asked for sliding out.
  hunkledger: { tint: [.42, .84, .30], cam: [-2.2, 1.85, 8.6], at: [.25, .98, 0], sun: [.05, .09], map: `
    for(int j=0;j<7;j++){ vec3 k=p-vec3(0.,.12+float(j)*.245,0.); bool odd=j==4; if(odd) k.x-=1.05; k.xz*=rot(odd?.34:.10+.05*sin(float(j)*2.3)); add(rb(k,vec3(1.42,.088,.92),.035), odd?GLASS:j%3==1?LAV:DARK); }` },
  // Medicine and voice: a capsule, and the sound it makes on still water.
  ayuvox: { tint: [.16, .82, .74], cam: [0, 1.75, 8.8], at: [0, 1.22, 0], sun: [-.07, .06], wave: 1, map: `
    vec3 q=p-vec3(0.,1.32,0.); q.xy*=rot(.52); q.yz*=rot(-.18); float y=q.y; vec3 k=q; k.y-=clamp(k.y,-.72,.72);
    float d=length(k)-.52; add(max(d,-(y-.015)), GLASS); add(max(d,y+.015), PAPER);` },
  // The same page for three readers.
  akte: { tint: [1, .70, .16], cam: [-1.0, 1.35, 9.4], at: [0, 1.16, 0], sun: [.02, .07], map: `
    for(int j=0;j<3;j++){ vec3 k=p-vec3((float(j)-1.)*1.95,1.12,-.25*abs(float(j)-1.)); k.xz*=rot(-.30+.12*float(j)); float n=j==0?3.:j==1?6.:11., h=1.62/n, r=clamp(floor((k.y+.81)/h),0.,n-1.);
      vec3 l=k; l.y-=-.81+h*(r+.5); float w=.56-.20*step(r,.5)-.07*fract(r*.618*n); l.x+=.56-w;
      float line=rb(l-vec3(0.,0.,.07),vec3(w,h*.21,.05),.008);
      add(max(rb(k,vec3(.74,1.04,.07),.03),-line), j==1?GLASS:DARK); add(line+.012, CORE); }` }
}

// The sun hangs behind the object: sun is how far right and up of the middle, in radians
const sun = s => { const f = s.at.map((v, i) => v - s.cam[i]), l = Math.hypot(...f), [x, y, z] = f.map(v => v / l), h = Math.hypot(x, z), a = s.sun; return [x - z / h * a[0], y + a[1], z + x / h * a[0]].map(v => v.toFixed(4)) }
const frag = s => `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uPrev; uniform vec2 uRes; uniform int uN; out vec4 o;
const vec3 TINT=vec3(${s.tint.map(v => v.toFixed(3))});
const int GLASS=1,CHROME=2,DARK=3,PAPER=4,ORANGE=5,BLUE=6,CORE=7,WHITE=8,ORANGEGLOW=9,LAV=10,FLOOR=11;
uint seed; float rnd(){ seed=seed*747796405u+2891336453u; uint w=((seed>>((seed>>28u)+4u))^seed)*277803737u; return float((w>>22u)^w)/4294967295.; }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float rb(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float rod(vec3 p, vec3 a, vec3 b, float r){ vec3 u=p-a,v=b-a; return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.))-r; }
float D; int M; void add(float d, int m){ if(d<D){ D=d; M=m; } }
float map(vec3 p){ D=1e3; M=0; ${s.map}
  ${s.wave ? 'float r=length(p.xz-vec2(.35,.1)); add((p.y-.055*sin(r*8.5)*exp(-r*.42)*smoothstep(0.,.5,r))*.8, FLOOR);' : 'add(p.y, FLOOR);'} return D; }
vec3 nor(vec3 p){ vec2 e=vec2(1.,-1.)*.0006; return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx)); }
// The studio: the poster's sun behind, a tall lavender softbox on the right, a blue one on the left, a wide one above
const vec3 SUN=normalize(vec3(${sun(s)}));
vec3 sky(vec3 d, bool eye){
  float c=dot(d,SUN); vec3 v=mix(vec3(.006,.007,.012),vec3(.016,.020,.040),smoothstep(-.1,.5,d.y));
  v+=mix(vec3(.022,.034,.085),TINT*.07,.35)*exp(-(1.-c)*30.);
  float disc=smoothstep(cos(.1505),cos(.1495),c); vec3 pure=pow(TINT,vec3(1.7)), low=pure*mix(vec3(.62,.62,.70),vec3(1.,.40,.30),step(.6,TINT.r-TINT.b));
  vec3 face=mix(low,mix(pure,vec3(1.,.90,.70),.30),smoothstep(-.13,.14,d.y-SUN.y));
  if(eye) return mix(v,face*.80,disc);
  v+=face*disc*20.;
  v+=vec3(.80,.77,1.)*5.2*smoothstep(.02,.0,abs(d.z-.10)-.24)*smoothstep(.02,.0,abs(d.y-.42)-.40)*step(0.,d.x);
  v+=vec3(.28,.48,1.)*4.6*smoothstep(.02,.0,abs(d.z+.05)-.20)*smoothstep(.02,.0,abs(d.y-.34)-.30)*step(d.x,0.);
  v+=vec3(1.,.97,.94)*2.6*smoothstep(.03,.0,abs(d.x)-.30)*smoothstep(.03,.0,abs(d.z-.22)-.20)*step(0.,d.y);
  return v;
}
vec3 ball(){ float z=rnd()*2.-1.,a=rnd()*6.2831853,r=sqrt(1.-z*z); return vec3(r*cos(a),r*sin(a),z); }
float fres(float c, float f0){ return f0+(1.-f0)*pow(1.-c,5.); }
void main(){
  ivec2 px=ivec2(gl_FragCoord.xy); seed=uint(px.x)*1973u+uint(px.y)*9277u+uint(uN)*26699u+1u; rnd(); rnd();
  vec2 uv=(gl_FragCoord.xy+vec2(rnd(),rnd())-.5-uRes*.5)/uRes.y;
  vec3 ro=vec3(${s.cam.map(v => v.toFixed(3))}), ta=vec3(${s.at.map(v => v.toFixed(3))}), f=normalize(ta-ro), r=normalize(cross(f,vec3(0.,1.,0.))), u=cross(r,f);
  vec3 rd=normalize(f*2.35+r*uv.x+u*uv.y); float fd=length(ta-ro); vec3 fp=ro+rd*fd/dot(rd,f);
  float la=rnd()*6.2831853, lr=sqrt(rnd())*.045; ro+=(r*cos(la)+u*sin(la))*lr; rd=normalize(fp-ro);
  vec3 T=vec3(1.), L=vec3(0.); bool eye=true, in_=false;
  for(int b=0;b<11;b++){
    float t=.004; bool hit=false; vec3 p; float sgn=in_?-1.:1.;
    for(int i=0;i<150;i++){ p=ro+rd*t; float d=map(p)*sgn; if(d<.0005*max(1.,t*.4)){ hit=true; break; } t+=d*.92; if(t>40.) break; }
    if(!hit){ L+=T*sky(rd,eye); break; }
    map(p); int m=M; vec3 n=nor(p)*sgn;
    if(in_) T*=exp(-(vec3(1.04)-TINT)*t*.80);
    if(m==CORE){ L+=T*mix(pow(TINT,vec3(1.5)),vec3(1.),.05)*(eye?1.25:8.); break; }
    if(m==WHITE){ L+=T*vec3(1.,.95,.90)*(eye?1.6:6.); break; }
    if(m==ORANGEGLOW){ float c=max(dot(n,-rd),0.); L+=T*mix(vec3(1.,.46,.10),vec3(1.,.20,.02),1.-c)*(eye?.95:5.); break; }
    if(m==GLASS){
      float eta=in_?1.47:1./1.47, c=min(dot(n,-rd),1.); vec3 h=normalize(n+ball()*.012); vec3 q=refract(rd,h,eta);
      float F=dot(q,q)<.1?1.:fres(in_?sqrt(max(1.-1.47*1.47*(1.-c*c),0.)):c,.036);
      if(rnd()<F){ rd=reflect(rd,h); ro=p+n*.003; } else { rd=q; ro=p-n*.004; in_=!in_; }
      continue;                                                       // still counts as looking straight at things
    }
    vec3 alb=vec3(.02), f0=vec3(.04); float rough=.08;
    if(m==CHROME){ alb=vec3(0.); f0=vec3(.90,.91,.95); rough=.05; }
    if(m==DARK){ alb=vec3(.012,.012,.018); f0=vec3(.20,.20,.25); rough=.20; }
    if(m==LAV){ alb=vec3(.52,.50,.72); rough=.12; }
    if(m==PAPER){ alb=vec3(.84,.83,.86); rough=.07; }
    if(m==ORANGE){ alb=vec3(.95,.30,.04); rough=.05; }
    if(m==BLUE){ alb=vec3(.07,.22,.86); rough=.05; }
    if(m==FLOOR){ alb=vec3(.008,.008,.012); f0=vec3(.055); rough=${s.wave ? '.02' : '.10'}; }
    vec3 h=normalize(n+ball()*rough*sqrt(rnd())); float c=max(dot(h,-rd),0.); vec3 F=f0+(1.-f0)*pow(1.-c,5.); float pr=clamp(max(F.r,F.b),.12,1.); if(m==CHROME) pr=1.;
    ro=p+n*.003; eye=m==FLOOR||m==CHROME&&false;
    if(rnd()<pr){ rd=reflect(rd,h); if(dot(rd,n)<0.) break; T*=F/pr; } else { rd=normalize(n+ball()); T*=alb/(1.-pr)*(1.-F); }
    float k=max(T.r,max(T.g,T.b)); if(b>3){ if(rnd()>k) break; T/=k; }
  }
  L=min(L,vec3(9.)); o=vec4(L,1.)+(uN>0?texelFetch(uPrev,px,0):vec4(0.));
}`
const show = `#version 300 es
precision highp float; uniform sampler2D uPrev; uniform vec2 uRes; out vec4 o;
void main(){ vec4 s=texelFetch(uPrev,ivec2(gl_FragCoord.xy),0); vec3 c=s.rgb/s.a; vec2 v=gl_FragCoord.xy/uRes-.5;
  c*=1.12*(1.-dot(v,v)*.45); c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.); }`

const [which = 'all', samples = '40', width = '560'] = process.argv.slice(2), W = +width, H = Math.round(W * .625)
const b = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage()
for (const name of which === 'all' ? Object.keys(scenes) : which.split(',')) {
  const t = Date.now()
  const url = await p.evaluate(async ({ frag, show, W, H, N }) => {
    const c = new OffscreenCanvas(W, H), gl = c.getContext('webgl2', { preserveDrawingBuffer: true, powerPreference: 'high-performance' })
    if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('no float targets')
    const prog = fs => { const pr = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 v=vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position=vec4(v*2.-1.,0.,1.); }'], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(k); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(pr, sh) } gl.linkProgram(pr); return pr }
    const tex = [0, 1].map(() => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, W, H); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return [t, f] })
    const trace = prog(frag), out = prog(show), u = (p, n) => gl.getUniformLocation(p, n)
    gl.viewport(0, 0, W, H); gl.useProgram(trace); gl.uniform2f(u(trace, 'uRes'), W, H)
    for (let i = 0; i < N; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, tex[i & 1][1]); gl.bindTexture(gl.TEXTURE_2D, tex[1 - (i & 1)][0]); gl.uniform1i(u(trace, 'uN'), i); gl.drawArrays(gl.TRIANGLES, 0, 3); if (i % 4 === 3) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4)); await new Promise(r => setTimeout(r)) } }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(out); gl.uniform2f(u(out, 'uRes'), W, H); gl.bindTexture(gl.TEXTURE_2D, tex[(N - 1) & 1][0]); gl.drawArrays(gl.TRIANGLES, 0, 3)
    const buf = new Uint8Array(await (await c.convertToBlob()).arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 8192) s += String.fromCharCode(...buf.subarray(i, i + 8192)); return btoa(s)
  }, { frag: frag(scenes[name]), show, W, H, N: +samples })
  writeFileSync(`shots/r-${name}.png`, Buffer.from(url, 'base64'))
  if (W >= 1600) execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `shots/r-${name}.png`, '-vf', 'nlmeans=s=2.2:p=5:r=11', `shots/n-${name}.png`])   // takes the last grain out
  if (W >= 1600) for (const [w, q, s] of [[1600, 86, ''], [640, 82, '-s']]) execFileSync('cwebp', ['-quiet', '-q', `${q}`, '-resize', `${w}`, '0', `shots/n-${name}.png`, '-o', `public/work/art-${name}${s}.webp`])
  console.log(name, ((Date.now() - t) / 1000).toFixed(1) + 's')
}
await b.close()

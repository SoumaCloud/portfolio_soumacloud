// The universe: rings of dust around the sun. In the opening the same grains fly off the written name.
import { context } from './gl.js'

const LINE = 1500
export async function createDust(far, near, count) {
  const total = count + LINE * 2, data = new Float32Array(total * 8)
  for (let i = 0; i < total; i++) {
    const line = i >= count
    const g = (Math.random() + Math.random() + Math.random() - 1.5) / 1.5
    // radius (1 = inner ring, 2 = outer ring), angle, lift, three seeds, place in the name
    const r = line ? 1 + (i - count) % 2 : Math.random() < .55 ? 2 + g * .30 : Math.random() < .6 ? 1 + g * .22 : 1.5 + g * .5
    data.set([r, line ? (i - count) / LINE * Math.PI : Math.random() * Math.PI * 2, line ? 0 : g * Math.random(), line ? 2 : Math.random(), Math.random(), Math.random(), 0, 0], i * 8)
  }
  const DPR = Math.min(devicePixelRatio, 2)
  const layers = await Promise.all([far, near].map(async (canvas, front) => {
    const c = await context(canvas, 'in vec4 vC; out vec4 o; void main(){ float d=length(gl_PointCoord-.5); o=vec4(vC.rgb, vC.a*smoothstep(.5,.28,d)); }', `
layout(location=0) in vec3 aRing; layout(location=1) in vec3 aSeed; layout(location=2) in vec2 aText;
uniform vec2 uRes,uC,uR1,uR2,uMouse,uPen; uniform float uRoll,uSpin,uT,uLeave,uWrite,uShow,uFront,uDay; out vec4 vC;
void main(){
  float line=step(1.5,aSeed.x), k=aRing.x-1.;
  float a=aRing.y+(line>.5?0.:uSpin*(k<.5?1.:.62)+uT*.02*(aSeed.y-.3));
  vec2 R=mix(uR1,uR2,k);
  vec2 q=vec2(cos(a),sin(a))*R; q.y+=aRing.z*7.;
  float c=cos(uRoll), s=sin(uRoll); vec2 ring=uC+vec2(q.x*c-q.y*s, q.x*s+q.y*c);
  float depth=sin(a);
  // Opening: a grain leaves the pen, rests on the name, then falls into orbit
  float order=aText.x<0.?0.:(aText.x-uPen.x)/max(uPen.y,1.);
  float w=line>.5?1.:smoothstep(0.,.10,uWrite-order*.9-aSeed.x*.03);
  float e=line>.5?1.:smoothstep(0.,1.,clamp((uLeave*1.6-aSeed.y*.6),0.,1.));
  vec2 rest=aText+vec2(sin(uT*1.7+aSeed.x*50.),cos(uT*1.3+aSeed.y*50.))*(1.+7.*aSeed.z*aSeed.z);
  rest+=(vec2(aSeed.y-.5,aSeed.z-.7)*vec2(60.,90.))*(1.-smoothstep(0.,.22,uWrite-order*.9));
  vec2 swirl=vec2(sin(aSeed.x*6.28+e*5.),cos(aSeed.y*6.28+e*4.))*sin(e*3.1416)*uRes.y*.10;
  vec2 p=mix(rest,ring,e)+swirl;
  vec2 dm=p-uMouse; float md=length(dm); p+=dm/max(md,1.)*exp(-md*md/5200.)*26.*(.3+aSeed.z)*(1.-line);
  gl_Position=vec4(p.x/uRes.x*2.-1., 1.-p.y/uRes.y*2., 0., 1.);
  float mine=e<.97?uFront:(uFront>.5?step(0.,depth):step(depth,0.));
  float nearness=.75+.35*depth;
  gl_PointSize=DPR*(line>.5?1.05:mix(1.,(.7+aSeed.z*1.7)*nearness,e))*mine;
  float lit=exp(-distance(p,uC)/(uR1.x*.75));
  vec3 col=aSeed.y<.16?vec3(1.,.58,.22):aSeed.y<.42?vec3(.47,.62,1.):mix(vec3(.66,.63,.92),vec3(.93,.93,1.),aSeed.z);
  col=mix(col,aSeed.y<.16?vec3(.92,.38,.04):vec3(.05,.045,.10),uDay);
  if(uFront<.5) col=mix(col,vec3(.12,.10,.20),lit*.85);                 // dark against the sun, light against the night
  float alpha=line>.5?.34*nearness:mix(.85*w,.30+.65*aSeed.z*nearness,e);
  vC=vec4(line>.5?mix(vec3(.78,.78,1.),vec3(.2,.18,.34),uDay):col, alpha*mine*(line>.5?uShow:mix(1.,uShow,e)));
}`.replaceAll('DPR', DPR.toFixed(3)))
    const { gl } = c, buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW)
    ;[[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o) })
    return { c, front }
  }))
  return {
    count,
    setText(points) {
      for (let i = 0; i < count; i++) { data[i * 8 + 6] = points[i * 2]; data[i * 8 + 7] = points[i * 2 + 1] }
      for (const { c } of layers) c.gl.bufferSubData(c.gl.ARRAY_BUFFER, 0, data)
    },
    resize(w, h) { for (const { c } of layers) c.size(w, h, DPR) },
    render(s) {
      for (const { c, front } of layers) {
        c.gl.clear(c.gl.COLOR_BUFFER_BIT)
        c.set({ uRes: [s.w, s.h], uC: [s.cx, s.cy], uR1: s.r1, uR2: s.r2, uRoll: s.roll, uSpin: s.spin, uT: s.t, uMouse: [s.mx, s.my], uPen: s.pen, uWrite: s.write, uLeave: s.leave, uShow: s.show, uFront: front, uDay: s.day })
        c.gl.drawArrays(c.gl.POINTS, 0, total)
      }
    }
  }
}

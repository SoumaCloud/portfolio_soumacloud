// The universe: two rings of dust around the sun, the stars behind everything, and motes that hang in the air.
// What is on the far side is painted into the sky, what is on the near side into a canvas in front of him. In the opening the same grains fly off the written name.
import { context } from './gl.js'

const LINE = 1500, STARS = 300
export async function createDust(far, near, count) {
  const AIR = count < 8000 ? 150 : 460, total = count + LINE * 2 + AIR + STARS, data = new Float32Array(total * 8), rnd = Math.random
  for (let i = 0; i < total; i++) {
    const line = i >= count && i < count + LINE * 2, star = i >= total - STARS, air = !star && i >= count + LINE * 2, g = (rnd() + rnd() + rnd() - 1.5) / 1.5, own = rnd()
    // Fine bands with gaps between them, as in the rings of a planet
    const wide = own < .60 ? 2 + (Math.round(g * 5) + (rnd() - .5) * .62) * .062 : own < .90 ? 1 + (Math.round(g * 3) + (rnd() - .5) * .6) * .06 : 1.5 + g * .62
    // radius (1 = inner ring, 2 = outer ring), angle, lift, three seeds (the first also names the kind: 2 = line, 3 = air, 4 = star), place in the name
    data.set(air || star ? [rnd(), rnd(), rnd(), star ? 4 : 3, rnd(), rnd(), 0, 0] : [line ? 1 + (i - count) % 2 : wide, line ? (i - count) / LINE * Math.PI : rnd() * Math.PI * 2, line ? 0 : g * rnd(), line ? 2 : rnd(), rnd(), rnd(), 0, 0], i * 8)
  }
  const layers = await Promise.all([far, near].map(async (canvas, front) => {
    // A grain is a soft point of light. One near the lens is out of focus: a flat disc, a little brighter at its rim. A fast scroll draws the stars out into lines.
    const c = await context(canvas, 'in vec4 vC; in float vBlur, vLong; out vec4 o; void main(){ vec2 q=(gl_PointCoord-.5)*2.; q.x*=vLong; float d=length(q); o=vec4(vC.rgb, vC.a*mix(exp(-d*d*4.5)*step(d,1.), smoothstep(1.,.86,d)*(.62+.38*d*d), vBlur)); }', `
layout(location=0) in vec3 aRing; layout(location=1) in vec3 aSeed; layout(location=2) in vec2 aText;
uniform vec2 uRes,uC,uR1,uR2,uPen,uSun,uWave; uniform vec3 uTint; uniform float uDpr,uRoll,uSpin,uT,uLeave,uWrite,uShow,uFront,uDay,uR,uFar,uRise,uWarp,uHorizon; out vec4 vC; out float vBlur, vLong;
void main(){
  vLong=1.; vBlur=0.;
  if(aSeed.x>3.5){                                                         // a star: far behind the light, never over the water
    vec2 p=vec2(aRing.x*uRes.x,fract(aRing.y-uFar/uRes.y*(.05+.09*aRing.z)*.6)*uRes.y); float l=distance(p,uSun)/uR;
    vLong=1.+uWarp*11.; gl_PointSize=uFront>.5?0.:uDpr*(1.5+2.*aRing.z*aRing.z)*vLong; gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.);
    vC=vec4(mix(vec3(.93),vec3(.24),uDay),(.30+.45*aSeed.y)*(.6+.4*sin(uT*(.5+aSeed.y)+aSeed.z*90.))*smoothstep(1.5,3.2,l)*step(p.y,uHorizon-4.)*uRise*mix(1.,.5,uDay)); return; }
  float line=step(1.5,aSeed.x)*step(aSeed.x,2.5), air=step(2.5,aSeed.x), k=aRing.x-1.;
  // The inner grains run faster, as anything in orbit does
  float a=aRing.y+(line>.5?0.:uSpin*1.05*pow(max(aRing.x,.4),-1.1)+uT*.02*(aSeed.y-.3));
  vec2 R=mix(uR1,uR2,k), q=vec2(cos(a),sin(a))*R; q.y+=aRing.z*6.+sin(a*3.+uT*.25+aRing.x*4.)*R.y*.022*(1.-line);
  float c=cos(uRoll), s=sin(uRoll); vec2 ring=uC+vec2(q.x*c-q.y*s, q.x*s+q.y*c);
  float depth=sin(a);
  // Opening: a grain leaves the pen, rests on the name, then falls into orbit
  float order=aText.x<0.?0.:(aText.x-uPen.x)/max(uPen.y,1.), kept=max(line,air);
  float w=mix(smoothstep(0.,.10,uWrite-order*.9-aSeed.x*.03),1.,kept);
  float e=mix(smoothstep(0.,1.,clamp((uLeave*1.6-aSeed.y*.6),0.,1.)),1.,kept);
  vec2 rest=aText+vec2(sin(uT*1.7+aSeed.x*50.),cos(uT*1.3+aSeed.y*50.))*(1.+7.*aSeed.z*aSeed.z);
  rest+=(vec2(aSeed.y-.5,aSeed.z-.7)*vec2(60.,90.))*(1.-smoothstep(0.,.22,uWrite-order*.9));
  vec2 swirl=vec2(sin(aSeed.x*6.28+e*5.),cos(aSeed.y*6.28+e*4.))*sin(e*3.1416)*uRes.y*.10;
  vec2 p=mix(rest,ring,e)+swirl;
  // Air: adrift over the whole screen; the nearer a mote, the faster it goes by
  if(air>.5){ float z=aRing.z; vec2 u=fract(aRing.xy+vec2(uT*(.0016+.004*z),-uT*(.0010+.0026*z)-uFar*(.00004+.00030*z))); p=(u*1.12-.06)*uRes+vec2(sin(uT*.21+aSeed.y*40.),cos(uT*.17+aSeed.z*40.))*14.*(.4+z); }
  // The wave of a pressed sun carries the dust out a little and lets it fall back
  vec2 v=p-uSun; float l=max(length(v),1.), push=uWave.y>0.?exp(-pow((l/uR-uWave.x)/(.22+.06*uWave.x),2.))*uWave.y:0.;
  p+=v/l*push*uR*.20;
  gl_Position=vec4(p.x/uRes.x*2.-1., 1.-p.y/uRes.y*2., 0., 1.);
  float blur=step(.9935,aSeed.x)*step(.25,depth)*step(.97,e)*(1.-line)*(1.-air);
  float side=step(0.,depth)*(1.-air), mine=e<.97?uFront:(uFront>.5?side:1.-side);
  float nearness=.72+.38*depth;
  float glint=pow(max(sin(uT*(.6+1.7*aSeed.y)+aSeed.z*97.),0.),20.)*step(.90,fract(aSeed.z*13.7));
  float size=line>.5?.9:air>.5?.9+aRing.z*1.3:mix(1.,(.75+pow(aSeed.z,5.)*1.9)*nearness+glint*1.2,e);
  size=mix(size, 7.+11.*aSeed.z, blur);
  gl_PointSize=uDpr*size*(1.+push*.5)*mine*(blur>.5?1.:1.55);
  // White dust. Close to the sun it takes its colour.
  float lit=exp(-max(l/uR-1.,0.)*1.5), over=exp(-distance(p,uC)/(uR1.x*.75));
  vec3 col=mix(mix(vec3(.93,.92,.95),uTint,step(.35+.9*aSeed.y,lit)),vec3(.10),uDay);
  if(uFront<.5&&air<.5) col=mix(col,vec3(.08),over*.80);                 // dark against the sun, light against the night
  float alpha=line>.5?.16*nearness:mix(.85*w,(.20+.58*aSeed.z)*nearness*(1.+lit*.6)+glint*.5,e);
  if(air>.5) alpha=(.10+.36*aSeed.z)*(.35+1.1*lit)*(.6+.4*sin(uT*.5+aSeed.y*60.))*uRise;
  alpha=mix(alpha, (.05+.04*lit)*uRise*(1.-uDay*.5)*smoothstep(1.5,3.2,l/uR), blur);      // none in front of him
  vBlur=blur;
  vC=vec4(line>.5?mix(vec3(.80),vec3(.2),uDay):col, min(alpha*(1.+push*1.6),1.)*mine*(air>.5?1.:line>.5?uShow:mix(1.,uShow,e)));
}`)
    const { gl } = c, buf = gl.createBuffer(), kept = gl.createVertexArray()
    gl.bindVertexArray(kept); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW)
    ;[[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o) })
    gl.bindVertexArray(null)
    return { c, buf, kept, canvas }
  }))
  let share = 1
  return {
    count,
    set share(v) { share = v },                  // a slow computer draws fewer grains
    resize(w, h, dpr) { if (near !== far) layers[1].c.size(w, h, dpr) },      // the far one belongs to the sky
    setText(points) {
      for (let i = 0; i < count; i++) { data[i * 8 + 6] = points[i * 2]; data[i * 8 + 7] = points[i * 2 + 1] }
      for (const { c, buf } of layers) { c.gl.bindBuffer(c.gl.ARRAY_BUFFER, buf); c.gl.bufferSubData(c.gl.ARRAY_BUFFER, 0, data) }
    },
    // front: 0 behind him, 1 in front
    render(s, front) {
      const { c, kept, canvas } = layers[front], { gl } = c
      c.set({ uRes: [s.w, s.h], uDpr: canvas.width / s.w, uC: [s.cx, s.cy], uR1: s.r1, uR2: s.r2, uRoll: s.roll, uSpin: s.spin, uT: s.t, uPen: s.pen, uWrite: s.write, uLeave: s.leave, uShow: s.show, uFront: front, uDay: s.day, uSun: [s.sx, s.sy], uR: s.sr, uTint: s.tint, uWave: s.wave, uFar: s.far, uRise: s.rise * s.glow, uWarp: s.warp, uHorizon: s.horizon })
      gl.bindVertexArray(kept)
      if (s.show > 0 || s.leave < 1) { const n = Math.round(count * share); gl.drawArrays(gl.POINTS, 0, n); gl.drawArrays(gl.POINTS, count, LINE * 2) }
      if (!front) gl.drawArrays(gl.POINTS, count + LINE * 2, AIR + STARS)
      gl.bindVertexArray(null)
    }
  }
}

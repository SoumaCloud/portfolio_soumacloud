// The sky: a low sun behind haze, or the planet of the project on show, over black water. The sun's surface, the planets, the clouds and the sea are
// modelled in Blender (tools/stage.py) and hold only light or ground, so that every chapter and both themes can light them here.
// Between two chapters a black moon crosses, and behind it the next world is already waiting.
import { context, fields, noise, picture, texture } from './gl.js'
import { WORLDS, world } from './planet.js'
import { box } from './boy.js'

// What is soft anyway is painted small and stretched: the light in the haze, the dust round the rim, the threads of an eclipse.
// Light in the haze: every point looks back at the sun, and what his hair covers on the way leaves a shadow in the air.
const AIR = 4, STEPS = 18
const soft = figure => `${fields}
uniform vec2 uRes,uSun,uMoon,uSize; uniform vec3 uFigure; uniform float uR,uT,uHaze,uCorona; uniform sampler2D uMap; out vec4 o;
void main(){
  vec2 p=vec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y)/uSize*uRes, dir=(p-uSun)/uR; float r=length(dir), air=0., thread=0.;
  float stream=r<2.6?fbm(dir*4.2+vec2(uT*.06,-uT*.045)):0.;
  if(uCorona>0.&&r<4.6){ vec2 n=dir/max(r,.01); thread=pow(fbm(n*3.4+vec2(r*.22-uT*.03,uT*.02)),2.)*.7+pow(vn(n*17.+r*.3),3.)*.5; }
${figure ? `  if(r<4.6&&uHaze>0.){
    vec2 d=(uSun-p)/${STEPS}.; float g=hash(gl_FragCoord.xy);
    for(int i=0;i<${STEPS};i++){ vec2 q=p+d*(float(i)+g), u=(q-uFigure.xy)/(uFigure.z*vec2(${box[0]}.,${box[1]}.));
      float on=step(0.,u.x)*step(u.x,1.)*step(0.,u.y)*step(u.y,1.), body=texture(uMap,vec2((clamp(u.x,.002,.998)+1.)/3.,clamp(u.y,.002,.998))).r*on;
      air+=(1.-body)*smoothstep(1.35,.9,distance(q,uSun)/uR)*smoothstep(.96,1.04,distance(q,uSun+uMoon*uR)/uR); }
    air*=(.55+.9*vn(p/uR*1.6+vec2(uT*.05,-uT*.03)))/${STEPS}.*smoothstep(4.6,1.2,r)*smoothstep(1.,1.35,r); }` : ''}
  o=vec4(min(air,1.),stream,min(thread,1.),1.);
}`

const paint = `${noise}${world}
const vec3 SUN=vec3(.961,.541,.212);
uniform vec2 uRes,uSun,uMoon,uWave; uniform vec3 uTint,uL; uniform vec4 uOwn0,uOwn1; uniform vec2 uLod; uniform float uDpr,uR,uT,uRise,uHorizon,uDay,uDark,uCorona,uGem,uFar,uHaze,uFire,uSoft,uKind0,uKind1,uPick; out vec4 o;
uniform sampler2D uAir,uFace,uClouds,uSea0,uSea1,uMap0,uMap1;
void main(){
  vec2 at=vec2(gl_FragCoord.x,uRes.y*uDpr-gl_FragCoord.y)/uDpr, p=at;
  float H=uRes.y, g=hash(floor(gl_FragCoord.xy)+.5), deep=(at.y-uHorizon)/H;
  // A press on the sun sends one wave of light out. Everything it passes is bent for a moment, as behind a lens.
  vec2 ray=p-uSun; float gone=length(ray)/uR, wake=uWave.y>0.?exp(-pow((gone-uWave.x)/(.10+.05*uWave.x),2.))*uWave.y:0.;
  p-=ray/max(gone,.01)*wake*.13;
  float r=distance(p,uSun)/uR, out_=max(r-1.,0.); vec2 dir=(p-uSun)/uR;
  // One world gives way to the next grain by grain; kind: 0 the sun, 1 a planet
  bool next=g<uPick; float kind=next?uKind1:uKind0, sunny=1.-kind, shown=smoothstep(0.,2.,length(uMoon));
  vec4 air=texture(uAir,vec2(at.x,uRes.y-at.y)/uRes);
  // There is black, white, and one colour: the sun's or the planet's. It lies close around it and fades into black.
  vec3 night=mix(vec3(0.),vec3(.929,.922,.902),uDay), c=night, light=mix(mix(SUN,uTint,uFire),uTint,kind), low=light*mix(light,vec3(1.),.30);
  float slim=max(1.25*H/uRes.x,1.), fall=out_*min(slim,2.);      // on a phone the sun fills the screen, so its light ends sooner
  c+=low*exp(-fall*3.2)*.085*shown*(1.-uDay); c=mix(c,light,uDay*.26*exp(-fall*2.8)*shown);
  // Close to the rim it burns
  c+=light*light*exp(-out_*7.)*.62*sunny*shown*(1.-uDay); c=mix(c,light,uDay*sunny*exp(-out_*6.)*.50);
  // The halo is dust: dense at the rim, thinner with every step out, and always streaming
  float dust=exp(-max(r-1.05,0.)/(.040+.095*air.g))*(.44+.95*air.g), grain_=fract(g*17.+hash(floor(gl_FragCoord.yx)*1.7+31.4)*13.);      // two draws, or thin dust lies in rows
  if(r<2.4) c=mix(c,mix(mix(vec3(.93,.92,.95),light,exp(-out_*8.)*sunny)*(.46+.60*hash(floor(gl_FragCoord.xy)+9.5)),vec3(.20),uDay),step(grain_,dust*mix(.86,.52,kind))*mix(.92,.6,uDay));
  // Clouds, two sheets of them at their own pace. One sees them where the light shines through, further out the sky is black.
  float far_=texture(uClouds,vec2((at.x-uSun.x*.25)/(H*3.04)+uT*.0016,at.y/(H*.95)+uFar/H*.035)).r, near_=texture(uClouds,vec2(.3-(at.x-uSun.x*.4)/(H*4.7)-uT*.0024,at.y/(H*1.47)+.41+uFar/H*.08)).r;
  float lit=far_*.62+near_*.46;
  if(kind<.5&&r<1.02){
    vec3 n=vec3(dir.x,-dir.y,sqrt(max(1.-dot(dir,dir),0.))); float mu=n.z; n.yz=mat2(.94,.34,-.34,.94)*n.yz;       // the ball turns, tilted towards you
    float grain=texture(uFace,vec2((atan(n.x,n.z)+uT*.022)/6.2832,.5-asin(clamp(n.y,-1.,1.))/3.1416)).r;
    // One orange. It is only darker towards the edge and lower down, where bands of haze lie before it.
    vec3 disc=light*mix(1.04,.84,smoothstep(-.95,.98,dir.y));
    disc*=(.66+.38*pow(max(mu,0.),.5))*(1.+(grain-.48)*.26); disc*=1.-min(lit*.62*smoothstep(-.2,.9,dir.y),.60)*(1.-uDay*.6);
    c=mix(c,disc,smoothstep(1.014,.982,r)); }
  if(kind>.5){ vec4 b=next?world(uMap1,vec2(0.,1.),dir,uL,uT*.016,uOwn1,uTint,uLod.y,.0011,1./(uR*uDpr)):world(uMap0,vec2(0.,1.),dir,uL,uT*.016,uOwn0,uTint,uLod.x,.0011,1./(uR*uDpr));
    c=b.rgb*mix(1.,1.12,uDay)+c*(1.-b.a); }
  // The moon, and what is left of the light around it
  float over=length(p-uSun-uMoon*uR)/uR;
  c=mix(c,mix(vec3(0.),night,uDay),smoothstep(1.035,1.02,over)*step(length(uMoon),2.34));
  if(uCorona>0.&&r>1.&&r<4.5) c+=mix(light,vec3(.92,.92,.95),smoothstep(1.02,1.7,r)*.85)*air.b*(exp(-out_*2.1)*1.2+exp(-out_*9.)*(.25+.6*uDark))*uCorona*(1.-uDay*.8);
  if(r>1.){ float shine=exp(-fall*2.4)*shown*smoothstep(1.,1.25,r);
    c+=low*shine*lit*mix(.40,.26,kind)*(1.-uDay);
    c=mix(c,mix(vec3(.800,.790,.770),light,exp(-fall*2.6)*.45*shown),uDay*clamp(lit*.50,0.,.6)); }
  c+=light*air.r*uHaze*mix(.17,.11,kind)*exp(-fall*.8)*(1.-uDay);
  // The first light at the edge of the moon
  if(uGem>0.){ vec2 k=p-uSun+normalize(uMoon)*uR; float l=length(k)/uR;
    c+=(vec3(.96)*exp(-l*l*340.)*1.1+mix(light,vec3(1.),.25)*(exp(-l*9.)*.5+exp(-abs(k.y)/1.6)*exp(-abs(k.x)/uR*1.5)*.4))*uGem*(1.-uDay*.6); }
  // The sea: the light of the sun lies on it below him, everywhere else it is black with a little white on the waves
  float under=exp(-abs(at.x-uSun.x)/(uR*2.1));
  if(deep>0.){
    // The lower the horizon lies on the screen, the closer the camera is to the water: its waves move together
    float room=max(H-uHorizon,1.)/H, side=(at.x-uSun.x)/H; vec2 q=vec2(side/1.8+.5,deep/.338*clamp(.17/room,min(1.,.338/room),2.6)), sea=mix(texture(uSea0,q).rb,texture(uSea1,q).rb,uSoft); float gold=sea.x*exp(-side*side*slim*slim*11.)*shown;
    c=mix(vec3(0.),vec3(.885,.877,.857),uDay);
    c+=(light*smoothstep(.22,.92,gold)*mix(.62,.13,smoothstep(0.,.13,deep))*mix(1.,.7,kind)+vec3(.62)*sea.y*sea.y*.30)*(1.-uDay);      // strongest at the horizon, almost black where the text stands
    c=mix(c,light,uDay*gold*.50); c=mix(c,vec3(.58,.575,.56),uDay*clamp(sea.y*1.3-.12,0.,.5)); }
  vec3 line=light*.86; c+=(line-c*uDay)*(exp(-abs(deep)*H/1.4)*.42+exp(-max(-deep,0.)*H/(H*.035))*step(deep,0.)*.09)*under*(1.-uDark*.6);
  c+=(mix(line,vec3(.86),smoothstep(1.2,4.,gone))-c*uDay)*wake*.14;
  c=mix(night,c,uRise);
  o=vec4(c+(g-.5)*mix(min(.004+dot(c,vec3(.4)),.020),.016,uDay)*uRise,1.);      // a little grain against bands; black stays black
}`

export async function createSky(canvas, figure, still, redraw) {
  const [main, small, map, face, clouds, sea] = await Promise.all([context(canvas, paint, undefined, false), context(canvas, soft(figure)), figure && picture('/boy-map.webp'), ...['sun', 'clouds', figure && 'sea'].map(n => n && picture(`/stage/${n}.webp`))])
  const { gl } = main, sky = ['REPEAT', 'MIRRORED_REPEAT'], nothing = new ImageData(1, 1)
  main.sampler('uFace', 0); texture(gl, 0, face, { wrap: sky }); main.sampler('uClouds', 1); texture(gl, 1, clouds, { wrap: sky })
  small.sampler('uMap', 2); texture(gl, 2, map || nothing)
  const water = [3, 4].map(unit => ({ unit, tex: texture(gl, unit, sea || nothing, { wrap: ['MIRRORED_REPEAT', 'CLAMP_TO_EDGE'] }) }))
  main.sampler('uSea0', 3); main.sampler('uSea1', 4); main.sampler('uAir', 5); main.sampler('uMap0', 6); main.sampler('uMap1', 7)
  for (const unit of [6, 7]) texture(gl, unit, nothing)
  const haze = texture(gl, 5), frame = gl.createFramebuffer(); let W = 0, H = 0, wide = 0, high = 0
  // The picture of the sea comes alive with a loop; its films run at 24 pictures a second, so each one is faded into the next
  let waves, fresh = false, came = 0
  const wake = () => {
    waves = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, src: innerWidth < 860 ? '/stage/sea-s.mp4' : '/stage/sea.mp4' })
    waves.play().catch(() => {})
    const next = () => { fresh = true; waves.requestVideoFrameCallback?.(next) }; next()
  }
  // The planets are fetched when they are needed. Until one is there, the sun stays.
  const planets = {}, load = id => planets[id] ??= (async () => {
    const image = await picture(`/stage/planet-${id}.webp`); gl.activeTexture(gl.TEXTURE0 + 10)
    planets[id] = { tex: texture(gl, 10, image, { wrap: ['REPEAT', 'CLAMP_TO_EDGE'], mip: true }), own: WORLDS[id] }; image.close(); redraw?.()
  })().catch(e => { console.warn('A planet stays away.', e); planets[id] = {} })
  let now = null, before = null, turned = -9
  return {
    load,
    resize(w, h, dpr) {
      main.size(w, h, dpr); [W, H] = [canvas.width, canvas.height]; wide = Math.ceil(w / AIR); high = Math.ceil(h / AIR)
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, haze); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, wide, high, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, haze, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    },
    render(s) {
      if (!waves && sea && !still && !navigator.connection?.saveData) wake()
      if (fresh && waves?.readyState > 1) {
        water.reverse(); const [, { unit }] = water; gl.activeTexture(gl.TEXTURE0 + unit); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, waves)
        main.sampler('uSea0', water[0].unit); main.sampler('uSea1', unit); came = s.t; fresh = !waves.requestVideoFrameCallback
      }
      if (s.body) load(s.body)
      const want = planets[s.body]?.tex ? s.body : null
      if (want !== now) { before = now; now = want; turned = s.t; [before, now].forEach((id, i) => { if (id) { gl.activeTexture(gl.TEXTURE6 + i); gl.bindTexture(gl.TEXTURE_2D, planets[id].tex) } }) }
      const pick = still || s.dark > .6 ? 1 : Math.min((s.t - turned) / .8, 1), rings = 1 - Math.min(s.dark * 1.6, 1), own = id => WORLDS[id]?.map((v, i) => i === 3 ? v * rings : v) ?? [0, 0, 0, 0], corona = Math.max(s.dark, s.flare * .8), lod = Math.max(0, Math.log2(2048 / 6.283 / (s.sr * W / s.w)))
      gl.disable(gl.BLEND)
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, wide, high)
      small.set({ uRes: [s.w, s.h], uSize: [wide, high], uSun: [s.sx, s.sy], uMoon: s.moon, uFigure: s.figure, uR: s.sr, uT: s.t, uHaze: 1 - s.day, uCorona: corona }); gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H)
      main.set({ uRes: [s.w, s.h], uDpr: W / s.w, uSun: [s.sx, s.sy], uR: s.sr, uT: s.t, uRise: s.rise * s.glow, uTint: s.tint, uL: s.light, uHorizon: s.horizon, uDay: s.day, uMoon: s.moon, uDark: s.dark, uCorona: corona, uWave: s.wave, uGem: s.gem, uFar: s.far, uHaze: figure ? 1 : 0, uFire: s.fire,
        uSoft: Math.min((s.t - came) * 24, 1), uKind0: before ? 1 : 0, uKind1: now ? 1 : 0, uPick: pick, uOwn0: own(before), uOwn1: own(now), uLod: [lod, lod] })
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND)
    }
  }
}

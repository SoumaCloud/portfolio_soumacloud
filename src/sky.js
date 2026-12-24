// The poster's sky: a printed sun with grainy bands of light, stars, and slow swells of mist along the horizon.
import { context, noise } from './gl.js'

export async function createSky(canvas) {
  const DPR = Math.min(devicePixelRatio, 1.5)
  const c = await context(canvas, `${noise}
uniform vec2 uRes, uSun; uniform vec3 uTint; uniform float uR, uT, uRise, uHorizon, uDay; out vec4 o;
float swell(float x, float s){ return sin(x*.0046+uT*.32+s)*.55 + sin(x*.0103-uT*.45+s*2.3)*.28 + sin(x*.0019+uT*.16+s*1.7)*.8; }
void main(){
  vec2 p=vec2(gl_FragCoord.x, uRes.y*DPR-gl_FragCoord.y)/DPR;
  float H=uRes.y, g=hash(floor(gl_FragCoord.xy)+.5);
  float r=distance(p,uSun)/uR;
  vec3 night=mix(vec3(.008,.008,.012),vec3(.968,.964,.976),uDay), c=night;
  float warmth=smoothstep(.1,.5,uTint.r-uTint.b);                          // gold sinks into orange, other colours keep their hue
  float moon=(1.-warmth)*(1.-uDay);                                        // on black a cool light is a dark moon, lit from above
  // Six flat inks around the sun. Their edges break into grain, as on a screen print. On black only a thin line of lavender is left.
  float e=(g-.5)*.34;
  c=mix(c, mix(vec3(.009,.009,.014),vec3(.955,.955,.975),uDay), step(r+e*2.4, 5.0));
  c=mix(c, mix(vec3(.011,.012,.020),vec3(.925,.932,.968),uDay), step(r+e*2.0, 3.6));
  c=mix(c, mix(vec3(.017,.019,.034),vec3(.872,.892,.962),uDay), step(r+e*1.6, 2.6));
  c=mix(c, mix(vec3(.030,.035,.068),vec3(.790,.815,.955),uDay), step(r+e*1.2, 1.94));
  c=mix(c, mix(mix(vec3(.585,.610,.880),uTint*.85,moon),vec3(.735,.745,.975),uDay), step(r+e*mix(.35,.8,uDay), mix(1.275,1.50,uDay)));
  c=mix(c, mix(uTint*.86,vec3(.96,.46,.17),warmth*.8)*(1.-moon*.86), step(r+e*.45, 1.21));
  vec3 low=uTint*mix(vec3(.90,.88,.94),vec3(1.,.52,.34),warmth);
  vec3 disc=mix(mix(uTint,vec3(1.,.98,.90),.62), low, smoothstep(-.8,.95,(p.y-uSun.y)/uR));
  disc*=1.-moon*mix(.30,.93,smoothstep(-.95,.55,(p.y-uSun.y)/uR));
  c=mix(c, disc, smoothstep(1.006,.994,r));
  // Stars, only where the light has faded
  vec2 q=p+vec2(uT*.6,0.), gi=floor(q/34.), gp=fract(q/34.)-.5-.6*(vec2(hash(gi+7.),hash(gi+3.))-.5);
  float st=hash(gi), star=step(.80,st)*smoothstep(.040*(.5+hash(gi+1.)),.0,length(gp));
  c+=star*mix(vec3(.82,.84,1.),vec3(-.62,-.62,-.5),uDay)*smoothstep(1.7,3.6,r)*(.55+.45*sin(uT*1.4+st*90.));
  // Mist
  for(int i=0;i<4;i++){ float f=float(i);
    float y=uHorizon-H*(.150-.046*f)+swell(p.x*(1.+f*.15)+f*410.,f*2.1)*H*.015;
    float near=exp(-abs(p.x-uSun.x)/(uR*(2.3-.25*f)));
    vec3 m=mix(mix(vec3(.014,.014,.022), vec3(.062,.062,.100), near*(1.-f*.20))*(1.-f*.17), mix(vec3(.915,.918,.955),vec3(.80,.81,.95),near)+f*.012, uDay);
    m+=(uTint-m*uDay)*.55*near*exp(-max(p.y-y,0.)/(H*.012))*(.55-.1*f);
    m=mix(m, night, smoothstep(0.,H*.20,p.y-y+(g-.5)*H*.05));
    c=mix(c, m, smoothstep(-.8,.8,p.y-y)); }
  c=mix(night, c, uRise);
  c+=(g-.5)*mix(.026,.018,uDay)*uRise;
  o=vec4(c,1.);
}`.replaceAll('DPR', DPR.toFixed(3)), undefined, false)
  return {
    resize(w, h) { c.size(w, h, DPR) },
    render(s) {
      c.set({ uRes: [s.w, s.h], uSun: [s.sx, s.sy], uR: s.sr, uT: s.t, uRise: s.rise * s.glow, uTint: s.tint, uHorizon: s.horizon, uDay: s.day })
      c.gl.drawArrays(c.gl.TRIANGLES, 0, 3)
    }
  }
}

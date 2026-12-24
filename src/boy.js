// The figure: a real picture, cut out and lit live. Gold where he faces the sun, lavender where he turns away, black in between.
// Code falls through the black cloth. Now and then the picture tears and snaps back.
import { context, noise } from './gl.js'

export const box = [536, 748], head = [278, 262]      // the picture and the middle of his head, in drawing units
const PAD = 60, W = box[0] + PAD * 2, H = box[1] + PAD, GLYPHS = '01{}<>/=+*#;:$アウエオカキケサシスセタナニハヒホマムメラリルワ'.slice(0, 32)

function glyphMap() {
  const c = new OffscreenCanvas(512, 256), g = c.getContext('2d')
  g.fillStyle = '#fff'; g.font = '700 50px ui-monospace, Menlo, Consolas, "Hiragino Sans", "Noto Sans JP", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'
  ;[...GLYPHS].forEach((ch, i) => g.fillText(ch, i % 8 * 64 + 32, (i >> 3) * 64 + 34))
  return c
}

export async function createBoy(canvas) {
  const map = new Image(); map.src = '/boy-map.webp'; await map.decode()
  const [picture, c] = await Promise.all([createImageBitmap(map, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), context(canvas, `${noise}
uniform vec2 uSize,uLean,uSun; uniform vec3 uTint; uniform float uT,uTear,uLit,uR,uDay,uFoot; uniform sampler2D uMap,uGlyph; out vec4 o;
const vec2 BOX=vec2(${W}.,${H}.), IMG=vec2(${box[0]}.,${box[1]}.);
// The map holds three pictures side by side: brightness, cut-out, distance from the edge
vec3 at(vec2 p){
  vec2 u=(p-${PAD}.)/IMG; float on=step(0.,u.x)*step(u.x,1.)*step(0.,u.y); u=clamp(u,.002,.998);
  return vec3(texture(uMap,vec2(u.x/3.,u.y)).r, texture(uMap,vec2((u.x+1.)/3.,u.y)).r*on, texture(uMap,vec2((u.x+2.)/3.,u.y)).r*on);
}
float rain(vec2 p, float cell, float seed){
  vec2 id=floor(p/cell), f=fract(p/cell);
  float col=hash(vec2(id.x,seed)), speed=3.+col*7., len=9.+hash(vec2(id.x,seed+4.))*16.;
  float head=mod(uT*speed+col*90., len+14.), d=mod(head-mod(id.y,len+14.)+len+14., len+14.);
  float tail=d<len?pow(1.-d/len,1.7):0.;
  float n=floor(hash(id+floor(uT*(1.2+col*3.)+col*9.)*.37+seed)*32.);
  return texture(uGlyph,(vec2(mod(n,8.),floor(n/8.))+f*.84+.08)/vec2(8.,4.)).a*(tail*.7+step(d,1.)*1.3);
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y)/uSize*BOX;
  // Tears: a few strips slide sideways, in steps
  float beat=floor(uT*14.), strip=floor(p.y/(9.+26.*hash(vec2(beat,2.))));
  float on=step(1.-.42*uTear,hash(vec2(strip,beat)));
  vec2 q=p+vec2((hash(vec2(strip,beat+9.))-.5)*90.*on*uTear+(hash(vec2(floor(p.y/2.),beat))-.5)*2.2*uTear, 0.);
  float split=20.*uTear*(on*.8+.2);
  q+=uLean*vec2(1.,.5)*(at(q).z-.55)*15.;                                // the middle of the head turns further than its edge
  vec3 b=at(q); float l=b.x, a=b.y, h=b.z;
  vec2 g=vec2(at(q+vec2(5.,0.)).z-at(q-vec2(5.,0.)).z, at(q+vec2(0.,5.)).z-at(q-vec2(0.,5.)).z);
  vec2 away=-g/max(length(g),.001);
  vec2 s=uSun-q; float facing=dot(away,normalize(s)), near=exp(-length(s)/330.);
  float behind=smoothstep(uR*1.45,uR*.75,length(s));                      // edges in front of the disc catch it from behind
  float warm=max(smoothstep(-.35,.75,facing)*(.35+1.3*near), behind*1.05), edge=1.-h;

  float L=smoothstep(.05,.84,l);
  vec3 lav=vec3(.80,.77,1.), blue=vec3(.42,.60,1.);
  vec3 cool=mix(blue,lav,smoothstep(-.5,.6,away.y*-1.));                 // lavender from above, blue from below
  vec3 c=vec3(.006,.006,.010)+mix(blue,lav,L)*L*.030;                    // black, with just enough left to read his face
  float strand=pow(edge,3.6)*L*L;                                        // light that slips between the outer strands
  c+=(uTint*warm*1.35+cool*.24*(1.-warm*.6))*strand;
  float rim=smoothstep(.20,.015,h);
  c+=rim*(cool*.42*(1.-warm*.7)+uTint*warm*1.35)*(.40+.60*smoothstep(0.,.25,l+.12))*mix(1.,.62,uDay);
  c+=smoothstep(.88,.97,l)*mix(cool*.30,uTint*1.25,clamp(.25+warm,0.,1.))*(.55+.45*sin(p.x*.03-p.y*.05+uT*.8+uLean.x*3.));      // wire or metal: anything drawn almost white
  // Code, only in the black cloth
  float dark=(l+at(q+vec2(7.,0.)).x+at(q-vec2(7.,0.)).x+at(q+vec2(0.,7.)).x+at(q-vec2(0.,7.)).x)*.2;
  float cloth=(1.-smoothstep(.05,.16,dark))*smoothstep(.16,.55,h)*(.62+1.3*uTear);
  float r1=rain(q-uLean*20., 10.5, 1.), r2=rain(q+uLean*12.+31., 7., 5.);
  c+=(mix(lav,uTint,smoothstep(.75,1.2,r1))*r1*.30+blue*r2*.12)*cloth;

  // Torn copies, one of each light
  float A=at(q+vec2(split,0.)).y, B=at(q-vec2(split,0.)).y, k=.8*uTear;
  vec3 col=c*a+(lav*A+uTint*B)*(1.-a)*k; float alpha=max(a,max(A,B)*k);
  col+=(uTint*(1.-A)+lav*(1.-B))*a*uTear*.8;
  vec2 cell=floor(p/vec2(16.,6.)); float bit=step(1.-.05*uTear,hash(cell+beat))*step(.5,at(p+vec2((hash(cell+3.)-.5)*110.,0.)).y);
  col=mix(col,mix(lav,uTint,step(.6,hash(cell+8.))),bit*.85); alpha=max(alpha,bit*.85);
  o=vec4(col*uLit/max(alpha,.001),alpha*(1.-smoothstep(mix(${H}.-170.,uFoot-190.,uDay),mix(${H}.,uFoot,uDay),p.y)));
}`)])
  const { gl } = c
  const tex = (unit, name, image) => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.uniform1i(gl.getUniformLocation(c.prog, name), unit)
    for (const k of ['MIN', 'MAG']) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}_FILTER`], gl.LINEAR)
    for (const k of ['S', 'T']) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_WRAP_${k}`], gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
  }
  tex(0, 'uMap', picture); tex(1, 'uGlyph', glyphMap())
  let lx = 0, ly = 0
  return {
    resize() { c.size(canvas.offsetWidth, canvas.offsetHeight, Math.min(devicePixelRatio, 2)) },
    // sun: where the light is, in drawing units from his head
    render(s, sun) {
      lx += ((s.mx < 0 ? Math.sin(s.t * .4) * .35 : s.mx / s.w * 2 - 1) - lx) * .05
      ly += ((s.my < 0 ? 0 : s.my / s.h * 2 - 1) - ly) * .05
      gl.clear(gl.COLOR_BUFFER_BIT)
      c.set({ uSize: [canvas.width, canvas.height], uLean: [lx, ly], uSun: [head[0] + PAD + sun[0], head[1] + PAD + sun[1]], uR: sun[2], uTint: s.tint, uT: s.t, uTear: s.tear, uLit: s.rise, uDay: s.day, uFoot: Math.min(H - 20, head[1] + PAD + s.foot) })
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
  }
}

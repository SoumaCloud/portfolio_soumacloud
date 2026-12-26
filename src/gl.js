// The few lines of WebGL2 that everything in the scene shares.
// Calling it again on the same canvas adds a second program to the same picture: the sky, the far dust and the far planets are one canvas.
// The browser compiles in the background; the page stays free while this waits.
// A computer that would have to draw all this without a graphics chip gets no context, and the page shows its still poster instead.
export async function context(canvas, frag, vert, alpha = true) {
  const gl = canvas.getContext('webgl2', { alpha, antialias: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true })
  if (!gl) throw new Error('WebGL2 is not available')
  const prog = gl.createProgram(), later = gl.getExtension('KHR_parallel_shader_compile'), shaders = []
  for (const [type, src] of [[gl.VERTEX_SHADER, vert ?? 'void main(){ vec2 v=vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position=vec4(v*2.-1.,0.,1.); }'], [gl.FRAGMENT_SHADER, 'precision highp float;\n' + frag]]) {
    const sh = gl.createShader(type)
    gl.shaderSource(sh, '#version 300 es\n' + src); gl.compileShader(sh)
    gl.attachShader(prog, sh); shaders.push(sh)
  }
  gl.linkProgram(prog)
  while (later && !gl.isContextLost() && !gl.getProgramParameter(prog, later.COMPLETION_STATUS_KHR)) await new Promise(done => setTimeout(done, 8))
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(shaders.map(sh => gl.getShaderInfoLog(sh)).join('') || gl.getProgramInfoLog(prog) || 'WebGL context lost')
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  const at = {}
  return {
    gl, prog,
    size(w, h, dpr) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); gl.viewport(0, 0, canvas.width, canvas.height) },
    set(values) { gl.useProgram(prog); for (const [n, v] of Object.entries(values)) { at[n] ??= gl.getUniformLocation(prog, n); const a = Array.isArray(v) ? v : [v]; gl[`uniform${a.length}f`](at[n], ...a) } },
    sampler(name, unit) { gl.useProgram(prog); gl.uniform1i(gl.getUniformLocation(prog, name), unit) }
  }
}
// Puts a picture, a canvas or a film on a texture unit. mip: it will also be seen much smaller than it is
export function texture(gl, unit, image, { wrap = ['CLAMP_TO_EDGE', 'CLAMP_TO_EDGE'], mip = false } = {}) {
  const tex = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex)
  for (const [k, v] of [['MIN_FILTER', mip ? 'LINEAR_MIPMAP_LINEAR' : 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', wrap[0]], ['WRAP_T', wrap[1]]]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], gl[v])
  if (image) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
  if (mip) gl.generateMipmap(gl.TEXTURE_2D)
  return tex
}
// Decoded in the background and exactly as it is in the file, so handing it to the graphics chip does not hold up the page.
// Only the small file is kept, because two parts of the scene need the same one.
const files = {}
export const picture = async src => createImageBitmap(await (files[src] ??= fetch(src).then(r => r.blob())), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })

export const noise = `
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }`
// Smooth noise, a few layers of it, and cells: x is the distance to the nearest point, y to the second, zw name the cell
export const fields = `${noise}
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.54+vn(p*2.1+7.3)*.29+vn(p*4.3+3.1)*.17; }
vec4 cells(vec2 p){
  vec2 i=floor(p), f=fract(p); vec4 r=vec4(9.,9.,0.,0.);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)), c=i+g; float d=length(g+vec2(hash(c+.7),hash(c+5.3))-f);
    if(d<r.x) r=vec4(d,r.x,c); else if(d<r.y) r.y=d; }
  return r;
}`
// Wet black ooze under studio lights. n points at the viewer on z.
export const goo = `
vec3 goo(vec3 n, vec3 tint){
  vec3 r=reflect(vec3(0.,0.,-1.),n);
  float key=pow(max(dot(r,normalize(vec3(-.45,.75,.62))),0.),26.), strip=smoothstep(.16,.0,abs(r.y*.9+r.x*.35-.62))*smoothstep(.2,.7,r.z+.5);
  float fres=pow(1.-n.z,2.4);
  return vec3(.008)+vec3(.90)*key*.95+vec3(.74)*strip*.38+vec3(.55)*fres*.34*smoothstep(-.2,.8,-n.x)+tint*fres*.55*smoothstep(-.1,.8,n.x);
}`

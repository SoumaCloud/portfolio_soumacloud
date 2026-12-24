// Turns tools/art/figure.webp (the portrait, already cut out) into public/boy-map.webp: brightness | cut-out | distance from the edge, side by side.
// node tools/figure.mjs [out.webp]
import assert from 'node:assert'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { chromium } from 'playwright'
const out = process.argv[2] ?? 'public/boy-map.webp', w = 1340, h = 1870, N = w * h, art = 'data:image/webp;base64,' + fs.readFileSync('tools/art/figure.webp', 'base64')
const b = await chromium.launch({ executablePath: process.env.CHROME }), p = await b.newPage()
const [L, A] = (await p.evaluate(async ([w, h, art]) => {
  const make = (f = 'none') => { const g = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }); g.filter = f; g.imageSmoothingQuality = 'high'; return g }
  const step = (a, b, v) => { v = Math.min(Math.max((v - a) / (b - a), 0), 1); return v * v * (3 - 2 * v) }
  const img = new Image(); img.src = art; await img.decode()
  // The middle of his head lands where the page expects it (head in src/boy.js, times 2.5)
  const K = .96, place = g => { g.translate(695 - 970 * K, 655 - 870 * K); g.scale(K, K) }
  const read = f => { const g = make(); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.filter = f; place(g); g.drawImage(img, 0, 0); return g.getImageData(0, 0, w, h).data }
  const px = read('none'), soft = read('blur(9px)'), cut = make(); place(cut); cut.drawImage(img, 0, 0); const alpha = cut.getImageData(0, 0, w, h).data
  const wide = make('blur(16px)'); place(wide); wide.drawImage(img, 0, 0); const body = wide.getImageData(0, 0, w, h).data      // low where a strand is thin
  // The jacket: everything under the edge of the collar
  const coat = make('blur(2px)'); place(coat); coat.fillStyle = '#fff'; coat.beginPath()
  ;[[380, 1440], [480, 1370], [644, 1312], [668, 1414], [840, 1370], [1000, 1324], [1120, 1298], [1290, 1270], [1728, 1700], [1728, 2304], [0, 2304], [0, 1700]].forEach(q => coat.lineTo(...q)); coat.fill()
  // His eye and brow are painted over: he is a silhouette, and only his edges are lit
  const eye = make('blur(12px)'); place(eye); eye.beginPath(); eye.ellipse(705, 820, 135, 95, 0, 0, 7); eye.fill(); const plain = eye.getImageData(0, 0, w, h).data
  const cloth = coat.getImageData(0, 0, w, h).data, lum = (d, i) => (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255
  let l = '', a = ''; const lo = new Uint8Array(w * h), ao = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) {
    const j = i * 4, v = lum(px, j), s = lum(soft, j), warm = (px[j] - px[j + 2]) / 255, on = cloth[j + 3] / 255
    const skin = Math.max(step(.20, .36, s) * step(.10, .22, warm), plain[j + 3] / 255), ink = step(.015, .10, s - v)      // ink: lines darker than what is around them
    const face = .64, hair = .22 + .52 * step(.10, .42, v) + .20 * step(.01, .09, v - s)
    const jacket = .02 + .24 * ink
    const thin = .45 + .55 * step(.35, .8, body[j + 3] / 255)      // thin strands stay darker, or the sun would fill them
    lo[i] = Math.min((face * skin + hair * (1 - skin)) * (1 - on) * thin + jacket * on, .84) * 255; ao[i] = alpha[j + 3]
  }
  for (let i = 0; i < w * h; i += 32768) { l += String.fromCharCode(...lo.subarray(i, i + 32768)); a += String.fromCharCode(...ao.subarray(i, i + 32768)) }
  return [btoa(l), btoa(a)]
}, [w, h, art])).map(s => Buffer.from(s, 'base64')); await b.close()

// Distance in pixels to the nearest place outside him; the lower edge of the picture is not an edge of him
const d = new Float32Array(N), relax = (i, j, c) => { if (d[j] + c < d[i]) d[i] = d[j] + c }
for (let i = 0; i < N; i++) d[i] = A[i] > 150 ? 1e4 : 0
for (let y = 1; y < h; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; relax(i, i - 1, 1); relax(i, i - w, 1); relax(i, i - w - 1, 1.414); relax(i, i - w + 1, 1.414) }
for (let y = h - 2; y >= 0; y--) for (let x = w - 2; x > 0; x--) { const i = y * w + x; relax(i, i + 1, 1); relax(i, i + w, 1); relax(i, i + w + 1, 1.414); relax(i, i + w - 1, 1.414) }
const map = Buffer.alloc(N * 3); let area = 0
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, o = y * w * 3 + x; area += A[i] > 150; map[o] = L[i]; map[o + w] = A[i]; map[o + w * 2] = Math.min(Math.sqrt(d[i] / 230), 1) * 255 }
assert(area / N > .3 && area / N < .8, `the figure covers ${(area / N * 100).toFixed()}% of the picture, which cannot be right`)
fs.mkdirSync('node_modules/.cache/figure', { recursive: true }); fs.writeFileSync('node_modules/.cache/figure/map.gray', map)
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', `${w * 3}x${h}`, '-i', 'node_modules/.cache/figure/map.gray', '-frames:v', '1', 'node_modules/.cache/figure/map.png']); execFileSync('cwebp', ['-quiet', '-q', '88', '-m', '6', 'node_modules/.cache/figure/map.png', '-o', out])
console.log(`figure covers ${(area / N * 100).toFixed()}%, ${(fs.statSync(out).size / 1024).toFixed()} KB`)

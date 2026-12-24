// Turns tools/art/figure.jpg into public/boy-map.webp: brightness | cut-out | distance from the edge, side by side.
// The picture is public domain (CC0): https://publicdomainq.net/young-man-0007697/. Only the shoulders are drawn here.
// node tools/figure.mjs [out.webp]
import assert from 'node:assert'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { chromium } from 'playwright'
const out = process.argv[2] ?? 'public/boy-map.webp', w = 1340, h = 1870, N = w * h, photo = 'data:image/jpeg;base64,' + fs.readFileSync('tools/art/figure.jpg', 'base64')
const b = await chromium.launch(), p = await b.newPage()
const [L, A] = (await p.evaluate(async ([w, h, photo]) => {
  const make = (w, h, f = 'none') => { const g = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true }); g.filter = f; g.imageSmoothingQuality = 'high'; return g }
  const step = (a, b, v) => { v = Math.min(Math.max((v - a) / (b - a), 0), 1); return v * v * (3 - 2 * v) }
  const img = new Image(); img.src = photo; await img.decode()
  const PAD = 12, W = img.width * 3 + PAD * 2, H = img.height * 3 + PAD * 2, big = make(W, H); big.fillStyle = '#fff'; big.fillRect(0, 0, W, H); big.filter = 'blur(1.6px)'; big.drawImage(img, PAD, PAD, W - PAD * 2, H - PAD * 2)
  const px = big.getImageData(0, 0, W, H).data, white = i => Math.min(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) > 214
  // The paper is every white pixel that can be reached from the border, so the white of his eye stays
  const paper = new Uint8Array(W * H), todo = [0]; paper[0] = 1
  while (todo.length) { const i = todo.pop(), x = i % W; for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < W * H && !paper[j] && white(j)) { paper[j] = 1; todo.push(j) } }
  const sheet = (f, blur) => { const g = make(W, H), d = g.createImageData(W, H); for (let i = 0; i < W * H; i++) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = f(i) * 255; d.data[i * 4 + 3] = 255 } g.putImageData(d, 0, 0); const o = make(W, H, `blur(${blur}px)`); o.drawImage(g.canvas, 0, 0); return o.getImageData(0, 0, W, H).data }
  const cut = sheet(i => paper[i] ? 0 : 1, 5), blue = sheet(i => px[i * 4 + 2] > px[i * 4] + 50 ? 1 : 0, 9), brown = sheet(i => { const v = px[i * 4] * .3 + px[i * 4 + 1] * .59 + px[i * 4 + 2] * .11; return !paper[i] && px[i * 4] > px[i * 4 + 2] + 25 && v > 95 && v < 158 ? 1 : 0 }, 12), done = make(W, H), d = done.createImageData(W, H)
  for (let i = 0; i < W * H; i++) {
    const v = (px[i * 4] * .3 + px[i * 4 + 1] * .59 + px[i * 4 + 2] * .11) / 255, coat = step(.35, .6, blue[i * 4] / 255), drawn = 1 - step(.12, .40, v)      // drawn: the ink lines
    const skin = step(.6, .72, v), hair = step(.18, .42, brown[i * 4] / 255) * (1 - skin), ink = .02 + .72 * hair      // ink turns into light on his hair
    const face = (.30 + .32 * skin) * (1 - drawn) + ink * drawn, cloth = .02 + .24 * drawn
    d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = (face * (1 - coat) + cloth * coat) * 255; d.data[i * 4 + 3] = step(.42, .58, cut[i * 4] / 255) * 255
  }
  done.putImageData(d, 0, 0)
  const l = make(w, h), a = make(w, h), both = f => { f(l); f(a) }
  // Shoulders, then the picture over them with his head tipped back a little
  both(g => { g.fillStyle = g === a ? '#fff' : 'rgb(5,5,5)'; g.beginPath(); g.moveTo(250, 1120); g.bezierCurveTo(262, 1290, 214, 1370, 122, 1452); g.bezierCurveTo(44, 1530, 8, 1680, 0, 1870); g.lineTo(1340, 1870); g.bezierCurveTo(1326, 1680, 1284, 1520, 1150, 1420); g.bezierCurveTo(1030, 1340, 900, 1300, 850, 1180); g.lineTo(700, 1100); g.fill() })
  l.strokeStyle = 'rgba(255,255,255,.14)'; l.lineWidth = 9; l.filter = 'blur(3px)'; l.beginPath(); l.moveTo(330, 1390); l.bezierCurveTo(300, 1520, 300, 1700, 320, 1870); l.moveTo(930, 1330); l.bezierCurveTo(1010, 1480, 1040, 1660, 1040, 1870); l.stroke(); l.filter = 'none'
  both(g => { g.save(); g.translate(738, 508); g.rotate(9 * Math.PI / 180); g.scale(.625, .625); g.translate(-(PAD + 285 * 3), -(PAD + 225 * 3)); g.drawImage(done.canvas, 0, 0); g.restore() })
  const pick = (g, k) => { const d = g.getImageData(0, 0, w, h).data; let s = ''; const o = new Uint8Array(w * h); for (let i = 0; i < o.length; i++) o[i] = d[i * 4 + k]; for (let i = 0; i < o.length; i += 32768) s += String.fromCharCode(...o.subarray(i, i + 32768)); return btoa(s) }
  return [pick(l, 0), pick(a, 3)]
}, [w, h, photo])).map(s => Buffer.from(s, 'base64')); await b.close()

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

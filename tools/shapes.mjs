// What Blender needs from the browser: the icons of the inner ring as outlines, the letters set exactly as the site sets them.
// Needs the site at $U and pdftocairo.   node tools/shapes.mjs   ->  shots/shapes.json
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { around } from '../src/pages.js'

const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 900 } })
await p.emulateMedia({ reducedMotion: 'reduce' }); await p.goto(process.env.U ?? 'http://localhost:5190'); await p.evaluate(() => document.fonts.ready)
const css = await p.evaluate(() => { const g = document.querySelector('.greeting'), c = getComputedStyle(g), s = parseFloat(c.fontSize); return { gap: parseFloat(c.letterSpacing) / s, space: parseFloat(c.wordSpacing) / s, weight: c.fontWeight, stretch: c.fontStretch, faces: [...document.styleSheets].flatMap(s => [...s.cssRules]).filter(r => r.type === 5).map(r => r.cssText) } })
// A page that holds only the words, printed: the letters come out as curves
const em = 400
async function outline(text) {
  await p.setContent(`<style>${css.faces.join('')} body{margin:0} b{position:absolute;left:0;top:0;white-space:pre;font:${css.weight} ${em}px/1 'Mona Sans Variable';font-stretch:${css.stretch};letter-spacing:${css.gap}em;word-spacing:${css.space}em}</style><b>${text}</b>`)
  await p.evaluate(() => document.fonts.ready); const w = await p.evaluate(() => document.querySelector('b').offsetWidth)
  await p.pdf({ path: 'shots/n.pdf', width: '6000px', height: '600px', printBackground: true, pageRanges: '1' }); execFileSync('pdftocairo', ['-svg', 'shots/n.pdf', 'shots/n.svg'])
  const svg = readFileSync('shots/n.svg', 'utf8'), glyphs = Object.fromEntries([...svg.matchAll(/<g id="(glyph[^"]+)">\s*<path d="([^"]*)"/g)].map(m => [m[1], m[2]])), k = 96 / 72 / em
  const letters = [...svg.matchAll(/<use xlink:href="#(glyph[^"]+)" x="([\d.-]+)" y="([\d.-]+)"/g)].map(m => flat(glyphs[m[1]] ?? '', +m[2], +m[3], k)).filter(l => l.length)
  return { letters, wide: w / em }
}
// Straight pieces for every curve; corners stay corners
function flat(d, ox, oy, k) {
  const out = []; let c, at = [0, 0]
  for (const [, op, rest] of d.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
    const n = (rest.match(/-?[\d.]+/g) ?? []).map(Number)
    if (op === 'M') { c = [[n[0], n[1]]]; at = n; out.push(c) }
    if (op === 'L') { c.push([n[0], n[1]]); at = n }
    if (op === 'C') { const [a, b, e] = [n.slice(0, 2), n.slice(2, 4), n.slice(4, 6)]; for (let i = 1; i <= 14; i++) { const t = i / 14, u = 1 - t; c.push([0, 1].map(j => u ** 3 * at[j] + 3 * u * u * t * a[j] + 3 * u * t * t * b[j] + t ** 3 * e[j])) } at = e }
  }
  return out.filter(c => c.length > 2).map(c => c.map(([x, y]) => [(x + ox) * k, (y + oy) * k]).filter(([x, y], i, all) => !i || Math.hypot(x - all[i - 1][0], y - all[i - 1][1]) > 1e-5))
}
const inn = await outline('in'), tabs = []
for (const a of around) {
  if (a.icon.includes('orb-letter')) { tabs.push({ name: a.label, fill: inn.letters.flat(), box: [inn.wide, 1] }); continue }
  await p.setContent(a.icon)
  tabs.push({ name: a.label, ...await p.evaluate(() => {
    const svg = document.querySelector('svg'), size = svg.viewBox.baseVal.width, solid = svg.getAttribute('fill') !== 'none', lines = []
    for (const el of svg.querySelectorAll('path, circle')) for (const d of el.tagName === 'path' ? el.getAttribute('d').split(/(?<=[zZ])(?=[mM])|(?=M)/).filter(Boolean) : [null]) {
      let e = el; if (d) { e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', d); svg.append(e) }
      const L = e.getTotalLength(), n = Math.ceil(L / size * 220); lines.push({ closed: !d || /z\s*$/i.test(d), pts: Array.from({ length: n + 1 }, (_, i) => { const q = e.getPointAtLength(L * i / n); return [q.x / size, q.y / size] }) }); if (d) e.remove()
    }
    return solid ? { fill: lines.map(l => l.pts), box: [1, 1] } : { lines, box: [1, 1] }
  }) })
}
mkdirSync('shots', { recursive: true }); writeFileSync('shots/shapes.json', JSON.stringify({ tabs })); await b.close()
console.log(tabs.map(t => `${t.name}: ${(t.fill ?? t.lines).length}`).join(', '))

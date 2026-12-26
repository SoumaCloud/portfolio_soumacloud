// What a cut looks like: a streak of light, blocks of ice that split along the stroke, and chips. Used by the game.
// Lengths are in units, so the same throw looks the same on a phone; `unit` says how many pixels one is.
import { SIZE } from './game.js'

export const ICE = ['#cfd3da'], RED = '#e5504a', GOLD = '#f58a36'
const TAIL = 130, SQUARE = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]], FONT = '"Mona Sans Variable", system-ui, sans-serif'

// A block is painted once, then only moved: frosted glass with cracks, and its name on it
function paint(label, colour, px) {
  const c = document.createElement('canvas'), k = c.getContext('2d'), prod = label === 'prod', seed = [...label].reduce((n, l) => n * 31 + l.charCodeAt(0) | 0, 7)
  const rnd = i => { const v = Math.sin(seed + i * 78.233) * 43758.5453; return v - Math.floor(v) }
  c.width = c.height = px
  const body = k.createLinearGradient(0, 0, px, px)
  for (const [at, col] of prod ? [[0, '#1a1a1b'], [.5, '#060606'], [1, '#121213']] : [[0, '#f6f7f9'], [.3, colour], [1, `color-mix(in oklab, ${colour} 74%, #000)`]]) body.addColorStop(at, col)
  k.fillStyle = body; k.fillRect(0, 0, px, px)
  const hub = [px * (.25 + .5 * rnd(1)), px * (.2 + .5 * rnd(2))], ray = a => k.lineTo(hub[0] + Math.cos(a) * px * 1.5, hub[1] + Math.sin(a) * px * 1.5)
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * 6.283 + rnd(i) * .5
    k.beginPath(); k.moveTo(...hub); ray(a); ray(a + .5 + rnd(i + 20) * .4); k.closePath()
    k.fillStyle = `rgb(255 255 255 / ${(prod ? .05 : .22) * rnd(i + 40)})`; k.fill(); k.strokeStyle = `rgb(255 255 255 / ${prod ? .07 : .3})`; k.lineWidth = px / 130; k.stroke()
  }
  const w = px * (prod ? .045 : .03); k.lineWidth = w; k.strokeStyle = prod ? RED : 'rgb(255 255 255 / .85)'; k.strokeRect(w / 2, w / 2, px - w, px - w)
  k.font = `800 100px ${FONT}`; k.font = `800 ${Math.min(px * .32, px * 76 / k.measureText(label).width)}px ${FONT}`; k.textAlign = 'center'; k.textBaseline = 'middle'
  k.fillStyle = prod ? RED : '#08070c'; k.fillText(label, px / 2, px * .52)
  return c
}

// The part of a polygon on one side of a line through p along (dx, dy)
function side(poly, p, dx, dy, sign) {
  const at = q => sign * ((q[0] - p[0]) * dy - (q[1] - p[1]) * dx), out = []
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], u = at(a), v = at(b)
    if (u >= 0) out.push(a)
    if (u * v < 0) out.push([a[0] + (b[0] - a[0]) * u / (u - v), a[1] + (b[1] - a[1]) * u / (u - v)])
  })
  return out
}

export function createBlade(k, still) {
  const sprites = new Map(); let unit = 1, scale = 1, halves = [], chips = [], notes = [], stroke = [], tip = null
  const colour = b => b.colour ??= b.kind === 'prod' ? RED : b.kind === 'coffee' ? GOLD : ICE[Math.floor(Math.random() * ICE.length)]
  const sprite = b => { const id = b.label + colour(b); if (!sprites.has(id)) sprites.set(id, paint(b.label, colour(b), Math.max(8, Math.round(SIZE * unit * scale)))); return sprites.get(id) }
  const at = (b, draw) => { k.save(); k.translate(b.x * unit, b.y * unit); k.rotate(b.r); draw(SIZE * unit * (b.big ?? 1)); k.restore() }
  document.fonts.ready.then(() => sprites.clear())
  const blade = {
    resize(u, s) { unit = u; scale = s; sprites.clear() },
    get busy() { return stroke.length + halves.length + chips.length + notes.length > 0 },
    get tip() { return tip },
    lift() { stroke = []; tip = null },
    // Adds a point to the stroke. Returns the one before it when the hand is moving fast enough to cut.
    move(x, y, t) {
      const from = tip; stroke.push(tip = { x, y, t })
      return from && Math.hypot(x - from.x, y - from.y) / Math.max(1, t - from.t) > .0004 ? from : null
    },
    chip(x, y, n, colours, dx = 0, dy = 0) {
      if (!still) for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = .15 + Math.random() * .75; chips.push({ x, y, vx: Math.cos(a) * v + dx * .4, vy: Math.sin(a) * v + dy * .4, r: a, spin: v * 9, size: .006 + Math.random() * .016, life: 1, colour: colours[i % colours.length] }) }
    },
    split(b, dx, dy) {
      const c = Math.cos(-b.r), s = Math.sin(-b.r), n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n, p = [(Math.random() - .5) * .16, (Math.random() - .5) * .16]
      for (const sign of [1, -1]) halves.push({ poly: side(SQUARE, p, ux * c - uy * s, ux * s + uy * c, sign), sprite: sprite(b), big: b.big, x: b.x, y: b.y, r: b.r, vx: b.vx + uy * sign * .32 + ux * .12, vy: Math.min(b.vy, 0) * .4 - ux * sign * .32 - .12, spin: b.spin + sign * 2.2 })
      blade.chip(b.x, b.y, 16, ['#fff', colour(b), colour(b)], ux, uy)
    },
    note(words, x, y, colour) { notes.push({ words, x, y, colour, life: 1 }) },
    step(dt, real, now) {
      const fall = list => list.filter(b => { b.vy += 1.5 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.spin * dt; return b.y < k.canvas.height / scale / unit + .3 })
      halves = fall(halves); chips = fall(chips).filter(c => (c.life -= dt * 1.5) > 0); notes = notes.filter(n => (n.life -= real * 1.1) > 0); stroke = stroke.filter(p => now - p.t < TAIL)
    },
    draw(blocks, core = '#fff', width = 1) {
      for (const h of halves) at(h, size => {
        k.beginPath(); h.poly.forEach(([x, y]) => k.lineTo(x * size, y * size)); k.closePath()
        k.save(); k.clip(); k.drawImage(h.sprite, -size / 2, -size / 2, size, size); k.restore(); k.strokeStyle = 'rgb(255 255 255 / .8)'; k.lineWidth = 1.2; k.stroke()
      })
      for (const b of blocks) at(b, size => k.drawImage(sprite(b), -size / 2, -size / 2, size, size))
      for (const c of chips) at(c, () => { const s = c.size * unit; k.globalAlpha = Math.min(1, c.life * 1.6); k.fillStyle = c.colour; k.beginPath(); k.moveTo(-s, s * .6); k.lineTo(s * .9, s * .3); k.lineTo(0, -s); k.fill() })
      // The streak tapers from the tip to the tail and fades on the way
      const [tail] = stroke, glow = tail && k.createLinearGradient(tail.x * unit, tail.y * unit, tip.x * unit, tip.y * unit); glow?.addColorStop(0, '#f58a3600'); glow?.addColorStop(1, '#f58a36')
      if (stroke.length > 1) for (const [wide, tint] of [[.02 * width, glow], [.007 * width, core]]) {
        const left = [], right = []
        stroke.forEach((p, i) => { const q = stroke[Math.min(i + 1, stroke.length - 1)], o = stroke[Math.max(i - 1, 0)], n = Math.hypot(q.x - o.x, q.y - o.y) || 1, w = wide * i / stroke.length, nx = (q.y - o.y) / n * w, ny = (q.x - o.x) / n * w; left.push([p.x - nx, p.y + ny]); right.unshift([p.x + nx, p.y - ny]) })
        k.beginPath(); for (const [x, y] of [...left, ...right]) k.lineTo(x * unit, y * unit); k.fillStyle = tint; k.fill()
      }
      k.textAlign = 'center'
      for (const n of notes) { k.globalAlpha = Math.min(1, n.life * 2); k.font = `800 ${Math.round(unit * .05)}px ${FONT}`; k.lineJoin = 'round'; k.lineWidth = unit * .009; k.strokeStyle = 'rgb(5 4 9 / .75)'; k.strokeText(n.words, n.x * unit, (n.y - (1 - n.life) * .1) * unit); k.fillStyle = n.colour; k.fillText(n.words, n.x * unit, (n.y - (1 - n.life) * .1) * unit) }
      k.globalAlpha = 1
    }
  }
  return blade
}

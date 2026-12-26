// The cursor is a blade everywhere: a streak of light follows it, a click breaks ice, buttons lean towards it, a square closes
// around what can be pressed, and on the home page a stray bug flies up now and then to be cut. Mouse only; the real cursor stays.
import { BUGS, crosses, GRAVITY, SIZE } from './game.js'
import { createBlade, GOLD } from './blade.js'

const REST = 26, PAD = 4, UNIT = 560, TAG = 68      // UNIT: pixels in one unit of the blade
export function follow() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
  const root = document.documentElement, add = (tag, cls) => { const el = document.body.appendChild(Object.assign(document.createElement(tag), { className: cls })); el.ariaHidden = 'true'; return el }
  const canvas = add('canvas', 'trail'), k = canvas.getContext('2d'), blade = createBlade(k), el = add('i', 'cursor'), scale = Math.min(devicePixelRatio, 1.5), home = root.classList.contains('is-home')
  const now = { x: 0, y: 0, w: REST, h: REST }, plays = document.querySelector('.dock-play')
  let mx = 0, my = 0, over = null, pulled = null, down = false, seen = false, arena = false, running = false, last = 0, moved = 0, stray = null, next = 2.5, ignored = 0, count = 0
  const size = () => { canvas.width = innerWidth * scale; canvas.height = innerHeight * scale; blade.resize(UNIT, scale) }
  size(); addEventListener('resize', size)

  // Where the square wants to be: around a small thing, beside a picture as a label, or on the pointer
  const goal = () => {
    const box = over?.isConnected && [...over.getClientRects()].find(r => mx >= r.left - 9 && mx <= r.right + 9 && my >= r.top - 9 && my <= r.bottom + 9)
    const fits = box && box.width < 440 && box.height < 100, open = box && !fits && over.matches('a:has(img, video)'), pad = down ? 0 : PAD, s = open ? TAG : down ? REST * .5 : REST
    el.classList.toggle('on', !!fits); el.classList.toggle('open', !!open)
    if (open) el.style.setProperty('--c', getComputedStyle(over).getPropertyValue('--c'))
    return fits ? { x: box.left + box.width / 2, y: box.top + box.height / 2, w: box.width + pad * 2, h: box.height + pad * 2 } : { x: mx + (open ? 44 : 0), y: my - (open ? 44 : 0), w: s, h: s }
  }
  // A button leans towards the pointer and springs back
  const pull = to => {
    if (pulled && pulled !== to) pulled.style.translate = ''
    if ((pulled = to)) { const r = to.getBoundingClientRect(), [ox = 0, oy = 0] = to.style.translate.split(' ').map(parseFloat).map(v => v || 0); to.style.translate = `${((mx - r.left - r.width / 2 + ox) * .16).toFixed(1)}px ${((my - r.top - r.height / 2 + oy) * .3).toFixed(1)}px` }
  }
  const toss = () => { const wide = innerWidth / UNIT, high = innerHeight / UNIT, x = wide * (.15 + .7 * Math.random()); stray = { kind: 'bug', label: BUGS[Math.floor(Math.random() * BUGS.length)], x, y: high + SIZE, r: Math.random() - .5, spin: (Math.random() - .5) * 2, vx: (wide / 2 - x) * .2, vy: -Math.sqrt(2 * GRAVITY * high * (.5 + .25 * Math.random())) } }
  const cutStray = (from, p) => {
    blade.split(stray, p.x - from.x, p.y - from.y); count++; ignored = 0
    blade.note(count === 1 ? 'Bug cut' : `${count} bugs cut`, Math.max(.4, Math.min(innerWidth / UNIT - .4, stray.x)), stray.y, GOLD)
    plays.dataset.cut = count; plays.animate([{ scale: 1.18 }, { scale: 1 }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' }); stray = null; next = 5 + Math.random() * 6
  }

  const frame = t => {
    const ms = Math.min(t - last, 50), dt = ms / 1000, to = goal(), soft = 1 - Math.exp(-ms / 62), light = root.dataset.theme === 'light'; let left = 0; last = t
    for (const i in now) { now[i] += (to[i] - now[i]) * soft; left += Math.abs(to[i] - now[i]) }
    el.style.width = `${now.w.toFixed(1)}px`; el.style.height = `${now.h.toFixed(1)}px`; el.style.translate = `${(now.x - now.w / 2).toFixed(1)}px ${(now.y - now.h / 2).toFixed(1)}px`
    // One bug at a time, only for somebody who is moving the mouse, and less often for somebody who lets them go by
    const free = home && !arena && !root.classList.contains('opening') && !root.dataset.mode && t - moved < 5000
    if (stray) { stray.vy += GRAVITY * dt; stray.x += stray.vx * dt; stray.y += stray.vy * dt; stray.r += stray.spin * dt; if (arena || (stray.vy > 0 && stray.y > innerHeight / UNIT + SIZE)) { stray = null; next = (++ignored < 4 ? 7 : 18) + Math.random() * 6 } }
    else if (free && (next -= dt) <= 0) toss()
    blade.step(dt, dt, t)
    const busy = blade.busy || stray
    canvas.style.display = busy ? 'block' : 'none'
    if (busy) { k.setTransform(scale, 0, 0, scale, 0, 0); k.clearRect(0, 0, innerWidth, innerHeight); blade.draw(stray ? [stray] : [], light ? '#1d1d1f' : undefined, .7) }
    if (left > .3 || busy || free) requestAnimationFrame(frame); else running = false          // costs nothing while the mouse rests
  }
  const run = () => { if (!running && seen) { running = true; last = performance.now(); requestAnimationFrame(frame) } }
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return
    mx = e.clientX; my = e.clientY; moved = e.timeStamp; arena = !!e.target.closest?.('.arena canvas'); over = e.target.closest?.('a, button, summary, input, select') ?? null
    const tabs = !!e.target.closest?.('.dock, .mode, .modes, .oss-filter, .orb')      // glass has no outline, also not from the square
    if (!seen) { seen = true; now.x = mx; now.y = my }
    el.classList.toggle('seen', !arena && !tabs); pull(over?.matches('.button, .cue, .switch') ? over : null)
    if (arena) blade.lift()
    else for (const m of e.getCoalescedEvents?.() ?? [e]) { const p = { x: m.clientX / UNIT, y: m.clientY / UNIT }, from = blade.move(p.x, p.y, m.timeStamp); if (from && stray && crosses(from, p, stray)) cutStray(from, p) }
    run()
  }, { passive: true })
  addEventListener('scroll', run, { passive: true })
  addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; if (!arena) blade.chip(mx / UNIT, my / UNIT, 14, root.dataset.theme === 'light' ? ['#111012', '#111012', '#f58a36'] : ['#fff', '#cfd3da', '#f58a36']); run() }, { passive: true })
  addEventListener('pointerup', () => { down = false; run() }, { passive: true })
  root.addEventListener('pointerleave', () => { el.classList.remove('seen'); blade.lift(); pull(null) })
}

// Cut the bugs. The cursor is the blade: a fast stroke cuts a block of ice, and cutting the first one starts the game.
import { create, crosses, cut, LIVES, rank, SIZE, tick } from '../game.js'
import { createBlade, GOLD, ICE } from '../blade.js'

export function mount(doc) {
  const box = doc.querySelector('.arena')
  if (!box) return
  const $ = s => box.querySelector(s), canvas = $('canvas'), k = canvas.getContext('2d'), root = doc.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const lives = [...box.querySelectorAll('.lives i')], scale = Math.min(devicePixelRatio, 2), blade = createBlade(k, still)
  let W = 0, H = 0, g = create(2), state = 'idle', visible = false, last = 0, time = 0, hold = 0, shake = 0, handle = null, best = 0
  try { best = +localStorage.cuts || 0 } catch {}
  const text = (sel, v) => { const el = $(sel); if (el.textContent !== `${v}`) el.textContent = v }
  if (best) text('[data-best]', best)
  new ResizeObserver(() => { if (!canvas.offsetWidth) return; W = canvas.offsetWidth; H = canvas.offsetHeight; canvas.width = W * scale; canvas.height = H * scale; g.wide = W / H; if (handle) handle.x = g.wide / 2; blade.resize(H, scale) }).observe(canvas)
  // Before and after a round one block hangs in the middle. Cutting it starts the next round.
  const hang = label => { handle = { kind: 'handle', label, colour: ICE[0], x: W / H / 2 || 1, y: .5, r: -.08, spin: 0, vx: 0, vy: 0, big: 1.35 } }
  hang('start')

  const note = (words, x, y, colour) => blade.note(words, Math.max(.35, Math.min(W / H - .35, x)), y, colour)
  function hit(b, dx, dy) {
    blade.split(b, dx, dy)
    if (b === handle) return begin(doc.activeElement === $('[data-start]'))
    cut(g, b)
    if (b.kind === 'prod') { shake = still ? 0 : 1; note('That was prod', b.x, b.y, '#ff8d7c') }
    if (b.kind === 'coffee') note('Slow', b.x, b.y, GOLD)
    if (g.chain > 2 && !still) hold = .09
  }
  function begin(keys) {
    g = create(W / H); state = box.dataset.state = 'playing'; handle = null; text('[data-result]', ''); text('[data-rank]', '')
    if (keys) canvas.focus({ preventScroll: true })        // the button that had the focus disappears
    box.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' })
  }
  function end() {
    state = box.dataset.state = 'over'; delete root.dataset.ooze
    const { name, next, left } = rank(g.score), record = g.score > best && best
    if (g.score > best) { best = g.score; try { localStorage.cuts = best } catch {} text('[data-best]', best) }
    text('[data-result]', `${g.score} ${record ? 'points, your best yet' : g.score === 1 ? 'point' : 'points'}`)
    text('[data-rank]', next ? `You are ${name}. ${left} more and you are ${next}.` : `You are ${name}.`); text('[data-start]', 'Play again')
    setTimeout(() => { if (state === 'over') hang('again') }, 900)       // so the last stroke does not start a new round
  }
  function step(now) {
    if (!visible) return
    const real = Math.min((now - last) / 1000, .05); last = now; time += real; hold -= real; shake = Math.max(0, shake - real * 2.6)
    const dt = hold > 0 ? real * .2 : real
    if (state === 'playing') {
      for (const e of tick(g, dt)) {
        if (e.kind === 'miss') note('Missed', e.x, .93, '#ff8d7c')
        if (e.kind === 'chain') note(`${e.n} in a row, +${e.n}`, blade.tip?.x ?? g.wide / 2, Math.max(.2, blade.tip?.y ?? .4), GOLD)
      }
      text('[data-score]', g.score); text('[data-lives]', `${g.lives} of ${LIVES}`); lives.forEach((el, i) => el.classList.toggle('on', i < g.lives))
      if (g.lives === 1) root.dataset.ooze = ''; else delete root.dataset.ooze        // the sun turns red on the last life
      if (g.over) end()
    } else g.items = []
    if (handle && !still) { handle.y = .5 + Math.sin(time * 1.6) * .012; handle.r = Math.sin(time * .9) * .09 }
    blade.step(dt, real, now)
    k.setTransform(scale, 0, 0, scale, 0, 0); k.clearRect(0, 0, W, H)
    if (shake > 0) k.translate(Math.sin(time * 90) * shake * 9, Math.cos(time * 71) * shake * 6)
    if (g.slow > 0 && state === 'playing') { k.fillStyle = `rgb(255 194 61 / ${Math.min(1, g.slow) * .07})`; k.fillRect(0, 0, W, H) }
    blade.draw(handle ? [handle] : g.items); requestAnimationFrame(step)
  }

  $('[data-start]').addEventListener('click', () => { if (handle) hit(handle, 1, -.4); else begin(true) })
  for (const gone of ['pointerdown', 'pointerleave', 'pointerup', 'pointercancel']) canvas.addEventListener(gone, blade.lift)
  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect(), all = e.getCoalescedEvents?.() ?? []
    for (const m of all.length ? all : [e]) {
      const p = { x: (m.clientX - r.left) / H, y: (m.clientY - r.top) / H }, from = blade.move(p.x, p.y, m.timeStamp)
      if (from) for (const b of handle ? [handle] : state === 'playing' ? g.items : []) if (crosses(from, p, b, SIZE * .62 * (b.big ?? 1))) hit(b, p.x - from.x, p.y - from.y)
    }
  })
  // Without a mouse: the first letter of a block cuts it, the lowest one first
  canvas.addEventListener('keydown', e => {
    if (state !== 'playing' || e.metaKey || e.ctrlKey || e.altKey) return
    const b = g.items.filter(b => b.label[0].toLowerCase() === e.key.toLowerCase()).sort((a, b) => b.y - a.y)[0]
    if (b) hit(b, 1, Math.random() - .5)
  })
  new IntersectionObserver(([e]) => { const now = e.isIntersecting; if (now && !visible) { visible = true; last = performance.now(); requestAnimationFrame(step) } else visible = now; if (!visible) delete root.dataset.ooze }, { threshold: .4 }).observe(box)
}

// The projects are planets that never stop circling him. Each one slows as it passes the front, comes close and gets its name and its border, then travels on.
import { WORLDS } from './planet.js'

const TURN = 3.6, SLOW = .86      // seconds for one project to pass, and how much it slows at the front
const SIZE = { baid: .92, avents: 1.24, redshot: .88, clobber: .98, hunkledger: .76, ayuvox: 1, akte: 1.10 }
const smooth = t => t * t * t * (t * (t * 6 - 15) + 10), names = Object.keys(WORLDS)

export function createRing(list, still) {
  const cards = [...list.querySelectorAll('.card')].map((el, i) => ({ el, i, id: names.find(id => el.dataset.world === id), text: el.querySelector('.card-text'), tint: [1, 3, 5].map(i => parseInt(el.dataset.color.slice(i, i + 2), 16) / 255), edge: 0, seen: -1 })), n = cards.length
  let time = 0, rate = 1, push = 0, hold = false, down = null
  const wrap = d => { d = ((d % n) + n) % n; return d > n / 2 ? d - n : d }                   // the short way round

  cards.forEach(({ el }, i) => {
    el.addEventListener('focusin', () => { if (el.matches(':focus-within:has(:focus-visible)')) { hold = true; push = wrap(i - time) } })
    el.addEventListener('focusout', () => { hold = false })
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hold = true })
    el.addEventListener('pointerleave', () => { hold = false })
  })
  // A swipe across the poster sends the ring one project on
  addEventListener('pointerdown', e => { down = e.pointerType === 'touch' ? [e.clientX, e.clientY] : null }, { passive: true })
  addEventListener('pointerup', e => { if (down && scrollY < innerHeight / 3) { const x = e.clientX - down[0]; if (Math.abs(x) > 45 && Math.abs(x) > 2 * Math.abs(e.clientY - down[1])) push = Math.round(time) - Math.sign(x) - time } down = null }, { passive: true })

  let wide = 0, high = 0
  return {
    resize() { wide = cards[0].el.offsetWidth; high = cards[0].el.offsetHeight },
    // at: the angle where a card stands in front. place: angle -> [x, y, depth]. Gives back where every planet is and how large: w is 1 in front
    render(dt, at, place, small, opacity) {
      rate += ((hold || still ? 0 : 1) - rate) * Math.min(dt * 7, 1)                          // it glides to a stop under the pointer
      const step = push * Math.min(dt * 5, 1); push -= step; time += rate * dt / TURN + step
      const t = time - SLOW * Math.sin(time * Math.PI * 2) / (Math.PI * 2)
      return cards.map((c, i) => {
        const d = wrap(i - t), w = 1 - smooth(Math.min(Math.abs(d) / .8, 1)), [x, y, depth] = place(at + d * Math.PI * 2 / n), k = small * (.86 + depth * .14) + (1 - small) * w, open = Math.max(0, w * 3 - 2)
        c.edge = Math.min(Math.max(c.edge + (w > .9 ? dt / .9 : -dt / .3), 0), 1); if (still) c.edge = w > .9 ? 1 : 0
        c.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) scale(${k.toFixed(4)})`
        c.el.style.zIndex = w > .4 ? 7 : depth > 0 ? 5 : 1
        if (c.seen !== open) { c.seen = open; c.text.style.opacity = open.toFixed(3); c.el.classList.toggle('front', w > .9) }
        c.el.style.opacity = opacity < 1 ? opacity.toFixed(3) : ''
        const near = high * .10 * SIZE[c.id] * (.86 + depth * .14)
        return { ...c, x: x + wide * .20 * w, y: y - high * .05 * w, r: near + (high * .39 - near) * w, depth, w, card: [x - wide * k / 2, y - high * k / 2, wide * k, high * k] }
      })
    }
  }
}

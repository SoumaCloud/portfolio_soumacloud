// The projects never stop circling him. Each one slows as it passes the front, grows and gets its border, then travels on.
const TURN = 3.6, SLOW = .86      // seconds for one project to pass, and how much it slows at the front
const smooth = t => t * t * t * (t * (t * 6 - 15) + 10)

export function createRing(list, still) {
  const cards = [...list.querySelectorAll('.card')], n = cards.length
  let time = 0, rate = 1, push = 0, hold = false, down = null
  const wrap = d => { d = ((d % n) + n) % n; return d > n / 2 ? d - n : d }                   // the short way round

  cards.forEach((c, i) => {
    c.addEventListener('focusin', () => { if (c.matches(':focus-within:has(:focus-visible)')) { hold = true; push = wrap(i - time) } })
    c.addEventListener('focusout', () => { hold = false })
    c.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hold = true })
    c.addEventListener('pointerleave', () => { hold = false })
  })
  // A swipe across the poster sends the ring one project on
  addEventListener('pointerdown', e => { down = e.pointerType === 'touch' ? [e.clientX, e.clientY] : null }, { passive: true })
  addEventListener('pointerup', e => { if (down && scrollY < innerHeight / 3) { const x = e.clientX - down[0]; if (Math.abs(x) > 45 && Math.abs(x) > 2 * Math.abs(e.clientY - down[1])) push = Math.round(time) - Math.sign(x) - time } down = null }, { passive: true })

  return {
    // at: the angle where a card stands in front. place: angle -> [x, y, depth]
    render(dt, at, place, small, opacity) {
      rate += ((hold || still ? 0 : 1) - rate) * Math.min(dt * 7, 1)                          // it glides to a stop under the pointer
      const step = push * Math.min(dt * 5, 1); push -= step; time += rate * dt / TURN + step
      const t = time - SLOW * Math.sin(time * Math.PI * 2) / (Math.PI * 2)
      cards.forEach((c, i) => {
        const d = wrap(i - t), w = 1 - smooth(Math.min(Math.abs(d) / .8, 1)), [x, y, depth] = place(at + d * Math.PI * 2 / n)
        c.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) scale(${(small * (.86 + depth * .14) + (1 - small) * w).toFixed(4)})`
        c.style.zIndex = w > .4 ? 7 : depth > 0 ? 5 : 1
        c.style.setProperty('--w', w.toFixed(3)); c.style.opacity = opacity < 1 ? opacity.toFixed(3) : ''
        c.classList.toggle('front', w > .9)
      })
    }
  }
}

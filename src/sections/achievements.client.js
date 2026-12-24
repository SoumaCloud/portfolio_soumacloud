// The panes tip toward the pointer and the reflection follows, like holding a glass medal to the light.
export function mount(root) {
  if (!matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return
  for (const el of root.querySelectorAll('[data-tilt]')) {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
      el.style.cssText = `--rx:${(.5 - y) * 9}deg;--ry:${(x - .5) * 11}deg;--gx:${x * 100}%;--gy:${y * 100}%`
    })
    el.addEventListener('pointerleave', () => { el.style.cssText = '' })
  }
}
